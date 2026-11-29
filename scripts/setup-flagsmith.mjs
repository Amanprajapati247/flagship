import { loadLocalEnv, parseCliArgs } from './env-loader.mjs';

loadLocalEnv();
const args = parseCliArgs();

const API_BASE = (process.env.FLAGSMITH_API_URL || 'https://api.flagsmith.com/api/v1/').replace(/\/+$/, '');
const API_KEY = args['api-key'] || process.env.FLAGSMITH_API_KEY;
const PROJECT_ID = args['project-id'] || process.env.FLAGSMITH_PROJECT_ID;
const ENV_KEY = args['env-key'] || process.env.FLAGSMITH_ENV_KEY || process.env.VITE_FLAGSMITH_ENV_KEY;

if (!API_KEY || !PROJECT_ID || !ENV_KEY) {
  console.error(
    'Missing required configuration. Set FLAGSMITH_API_KEY, FLAGSMITH_PROJECT_ID, and FLAGSMITH_ENV_KEY in .env (or pass --api-key, --project-id, --env-key).'
  );
  process.exit(1);
}

async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Token ${API_KEY}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  if (!response.ok) {
    throw new Error(`Flagsmith API ${options.method || 'GET'} ${endpoint} failed (${response.status}): ${JSON.stringify(json)}`);
  }
  return json;
}

async function ensureFeature() {
  const list = await apiRequest(`/projects/${PROJECT_ID}/features/?search=onboarding_flow_variant`);
  const existing = list.results?.find((item) => item.name === 'onboarding_flow_variant');
  if (existing) {
    console.log(`Found existing feature onboarding_flow_variant (id=${existing.id}).`);
    return existing;
  }

  const created = await apiRequest(`/projects/${PROJECT_ID}/features/`, {
    method: 'POST',
    body: JSON.stringify({
      name: 'onboarding_flow_variant',
      type: 'MULTIVARIATE',
      initial_value: 'control',
      description: 'Controls whether new users see the 6-field classic form (control) or 2-step quick start (quick_start).',
      multivariate_options: [
        {
          type: 'unicode',
          string_value: 'quick_start',
          default_percentage_allocation: 50,
        },
      ],
    }),
  });
  console.log(`Created multivariate feature onboarding_flow_variant (id=${created.id}).`);
  return created;
}

async function enableFeatureInEnvironment(featureId) {
  const states = await apiRequest(`/environments/${ENV_KEY}/featurestates/?feature=${featureId}`);
  const state = states.results?.[0];
  if (!state) {
    console.warn('Could not locate environment feature state automatically; verify flag is enabled in Flagsmith UI.');
    return;
  }
  if (!state.enabled) {
    await apiRequest(`/environments/${ENV_KEY}/featurestates/${state.id}/`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled: true }),
    });
    console.log(`Enabled onboarding_flow_variant in environment ${ENV_KEY}.`);
  } else {
    console.log(`Feature onboarding_flow_variant is already enabled in environment ${ENV_KEY}.`);
  }
}

async function ensureMetric() {
  const list = await apiRequest(`/environments/${ENV_KEY}/experiment-metrics/`);
  const items = Array.isArray(list) ? list : list.results || [];
  const existing = items.find((m) => m.definition?.event === 'onboarding_completed');
  if (existing) {
    console.log(`Found existing experiment metric '${existing.name}' (id=${existing.id}).`);
    return existing;
  }

  const created = await apiRequest(`/environments/${ENV_KEY}/experiment-metrics/`, {
    method: 'POST',
    body: JSON.stringify({
      name: 'Onboarding Completion Rate',
      aggregation: 'occurrence',
      direction: 'up',
      definition: {
        version: 1,
        event: 'onboarding_completed',
      },
    }),
  });
  console.log(`Created experiment metric '${created.name}' (id=${created.id}).`);
  return created;
}

async function ensureAndStartExperiment(featureId, metricId) {
  const list = await apiRequest(`/environments/${ENV_KEY}/experiments/`);
  const items = Array.isArray(list) ? list : list.results || [];
  let experiment = items.find((exp) => exp.feature === featureId || exp.name === 'Onboarding Flow Optimization');

  if (!experiment) {
    experiment = await apiRequest(`/environments/${ENV_KEY}/experiments/`, {
      method: 'POST',
      body: JSON.stringify({
        feature: featureId,
        name: 'Onboarding Flow Optimization',
        hypothesis:
          'Replacing the 6-field upfront form with a 2-step quick start + live sample preview will increase onboarding_completed conversions.',
        metrics: [
          {
            metric: metricId,
            expected_direction: 'increase',
          },
        ],
      }),
    });
    console.log(`Created experiment '${experiment.name}' (id=${experiment.id}).`);
  } else {
    console.log(`Found existing experiment '${experiment.name}' (id=${experiment.id}, status=${experiment.status || 'unknown'}).`);
  }

  if (experiment.status !== 'running' && experiment.status !== 'active') {
    await apiRequest(`/environments/${ENV_KEY}/experiments/${experiment.id}/start/`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    console.log(`Started experiment id=${experiment.id}.`);
  }
}

async function main() {
  const feature = await ensureFeature();
  await enableFeatureInEnvironment(feature.id);
  const metric = await ensureMetric();
  await ensureAndStartExperiment(feature.id, metric.id);
  console.log('\nFlagsmith setup complete. You can now run: npm run simulate');
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
