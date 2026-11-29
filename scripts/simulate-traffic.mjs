import { Flagsmith } from '@flagsmith/nodejs';
import { loadLocalEnv, parseCliArgs } from './env-loader.mjs';
import { computeSummaryStats, createSeededRng, normalizeVariant, simulateUserOutcome } from './sim-math.mjs';

loadLocalEnv();
const args = parseCliArgs();

const dryRun = Boolean(args['dry-run']);
const userCount = Number(args.users || 300);
const seed = Number(args.seed || 42);
const envKey = args['env-key'] || process.env.FLAGSMITH_ENV_KEY || process.env.VITE_FLAGSMITH_ENV_KEY;
const apiUrl = process.env.FLAGSMITH_API_URL || 'https://edge.api.flagsmith.com/api/v1/';
const eventsApiUrl = process.env.FLAGSMITH_EVENTS_API_URL || 'https://events.api.flagsmith.com/';

if (!dryRun && !envKey) {
  console.error(
    'Missing FLAGSMITH_ENV_KEY. Set it in .env, pass --env-key <key>, or run with --dry-run for local verification.'
  );
  process.exit(1);
}

async function runSimulation() {
  const rng = createSeededRng(seed);
  const records = [];

  const flagsmith = dryRun
    ? null
    : new Flagsmith({
        environmentKey: envKey,
        apiUrl,
        enableEvents: true,
        eventProcessorConfig: {
          eventsApiUrl,
          maxBuffer: 250,
          flushInterval: 1000,
        },
      });

  let unenrolledWarnings = 0;

  console.log(
    `\nSimulating ${userCount} visitor sessions (${dryRun ? 'DRY RUN' : 'LIVE FLAGSMITH'}) with seed=${seed}...`
  );

  for (let i = 1; i <= userCount; i += 1) {
    const userId = `sim_visitor_${String(i).padStart(4, '0')}`;
    let variant = rng() < 0.5 ? 'control' : 'quick_start';

    if (!dryRun && flagsmith) {
      const flag = await flagsmith.getExperimentFlag('onboarding_flow_variant', userId, {
        cohort: 'hackathon_sim',
        channel: 'web',
      });
      variant = normalizeVariant(flag.value);
      if (!flag.experiment?.inExperiment) {
        unenrolledWarnings += 1;
      }
    }

    const { converted, elapsedSeconds } = simulateUserOutcome(variant, rng);
    records.push({ userId, variant, converted, elapsedSeconds });

    if (!dryRun && flagsmith && converted) {
      flagsmith.trackEvent('onboarding_completed', {
        identifier: userId,
        value: elapsedSeconds,
        traits: { cohort: 'hackathon_sim', channel: 'web' },
        metadata: {
          variant,
          fields_filled: variant === 'quick_start' ? 2 : 6,
        },
      });
    }
  }

  if (!dryRun && flagsmith) {
    console.log('Flushing buffered exposures and conversion events to Flagsmith...');
    await flagsmith.flushEvents();
    await flagsmith.close(5000);
  }

  const summary = computeSummaryStats(records);
  console.log('\n=== Simulation Summary ===');
  console.table({
    control: {
      Exposures: summary.arms.control.exposures,
      Conversions: summary.arms.control.conversions,
      'Conversion Rate %': summary.arms.control.ratePct,
      'Avg Time (s)': summary.arms.control.avgSeconds,
    },
    quick_start: {
      Exposures: summary.arms.quick_start.exposures,
      Conversions: summary.arms.quick_start.conversions,
      'Conversion Rate %': summary.arms.quick_start.ratePct,
      'Avg Time (s)': summary.arms.quick_start.avgSeconds,
    },
  });
  const liftPrefix = summary.relativeLiftPct >= 0 ? '+' : '';
  console.log(`Relative Lift (quick_start vs control): ${liftPrefix}${summary.relativeLiftPct}%`);

  if (!dryRun && unenrolledWarnings > 0) {
    console.warn(
      `\nWarning: ${unenrolledWarnings}/${userCount} evaluations reported inExperiment=false. Make sure the Experiment for 'onboarding_flow_variant' is STARTED in Flagsmith so exposures reconcile with conversions.`
    );
  }
}

runSimulation().catch((err) => {
  console.error('Simulation failed:', err);
  process.exit(1);
});
