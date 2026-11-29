# PulseBoard — Onboarding A/B Experiment with Flagsmith

**Toggle Wars Track 1: Test Something Real**

PulseBoard is a developer analytics SaaS onboarding flow built with React, TypeScript, and **Flagsmith Feature Flags & Experimentation**. It tests a real product hypothesis using a multivariate feature flag, automatic `$flag_exposure` tracking, custom conversion event tracking (`onboarding_completed`), and Flagsmith's built-in Bayesian statistics engine.

---

## Hypothesis

> **Hypothesis:** Replacing our traditional **6-field upfront workspace configuration form** (`control`) with a **2-step quick start + instant live sample workspace preview** (`quick_start`) behind the multivariate feature flag `onboarding_flow_variant` will increase **`onboarding_completed`** activation rate while cutting time-to-activate.

| Variant | Key | Traffic Split | User Experience |
| --- | --- | --- | --- |
| **Control** | `control` | 50% | Classic 6-field organization setup form (name, email, workspace, team size, role, stack) before entering the product. |
| **Treatment** | `quick_start` | 50% | Work email + starter pack selection, immediately opening a live sample telemetry workspace prior to 1-click activation. |

**Primary Metric:** `onboarding_completed` (`occurrence`, direction `up`)  
**Flag Key:** `onboarding_flow_variant`

---

## How Flagsmith Is Used

1. **Multivariate Feature Flag (`onboarding_flow_variant`):**
   - Configured in Flagsmith with `control` (default, 50%) and `quick_start` (multivariate option, 50%).
   - Evaluated per visitor identity via `@flagsmith/flagsmith` (`12.6.0`) in the browser and `@flagsmith/nodejs` (`9.5.0`) in the traffic simulation script.
2. **Experiment Exposure Tracking (`$flag_exposure`):**
   - Both `useExperiment('onboarding_flow_variant')` in React (`enableEvents: true`) and `flagsmith.getExperimentFlag(...)` in Node.js automatically record `$flag_exposure` whenever an identity is enrolled in the running experiment (`flag.experiment.inExperiment`).
3. **Conversion Tracking (`onboarding_completed`):**
   - When a visitor activates their workspace, `flagsmith.trackEvent('onboarding_completed', { identifier, value: elapsedSeconds, metadata })` is emitted and flushed (`flushEvents()`).
4. **Bayesian Decision & Winner Rollout:**
   - Flagsmith's Bayesian engine computes lift, 95% credible intervals, and win probability. Once a winner reaches target confidence, it can be rolled out to 100% directly from the same `onboarding_flow_variant` flag.

---

## Live Flagsmith Experiment Results

After running `npm run simulate -- --users 300 --seed 42` plus live interactive browser validation (`301` total enrolled identities in Flagsmith Cloud):

| Variant | Exposures | Conversion Rate (`Occ. Rate`) | Lift vs Control | 95% Credible Interval | Chance to Be Best |
| --- | --- | --- | --- | --- | --- |
| **Control (`control`)** | 178 | 25.8% | Baseline | Baseline | `< 1%` |
| **Variant_1 (`quick_start`)** | 123 | 47.2% | **+82.5%** | `[25.5%, 139.5%]` | **`> 99%`** |

![Flagsmith Experimentation Results](docs/flagsmith-experiment-results.png)
![PulseBoard Live Flagsmith Inspector](docs/pulseboard-live-inspector.png)

---

## Project Structure

```text
├── src/
│   ├── components/
│   │   ├── ClassicOnboardingForm.tsx   # Control: 6-field upfront form
│   │   ├── QuickStartOnboarding.tsx    # Treatment: 2-step quick start + sample workspace
│   │   ├── WorkspaceDashboard.tsx      # Activated workspace + next-visitor test trigger
│   │   └── ExperimentInspector.tsx     # Live Flagsmith key connector & SDK event stream
│   ├── experiment/
│   │   ├── config.ts                   # Flag keys, variant metadata, preview hashing
│   │   ├── FlagsmithClientWrapper.tsx  # FlagsmithProvider + useExperiment + trackEvent
│   │   └── __tests__/config.test.ts    # Vitest unit tests
│   └── App.tsx
├── scripts/
│   ├── env-loader.mjs                  # Zero-dependency .env loader & CLI arg parser
│   ├── sim-math.mjs                    # Deterministic PRNG + lift summary math
│   ├── setup-flagsmith.mjs             # Creates flag, metric, experiment & starts it
│   └── simulate-traffic.mjs            # Simulates 300 users via @flagsmith/nodejs
└── .env.example
```

---

## Setup & Run Instructions

### 1. Install dependencies
```bash
npm install
```

### 2. Configure Flagsmith

Copy `.env.example` to `.env` and fill in your Flagsmith credentials:

```bash
cp .env.example .env
```

#### Option A — Automated setup via API script
Set `FLAGSMITH_API_KEY` (Personal/Management API token), `FLAGSMITH_PROJECT_ID`, and `FLAGSMITH_ENV_KEY` (and `VITE_FLAGSMITH_ENV_KEY` to the same environment key), then run:

```bash
npm run setup:flagsmith
```

This creates the multivariate flag `onboarding_flow_variant` (`control` / `quick_start` 50/50), enables it, creates the `onboarding_completed` occurrence metric, creates the experiment, and starts it.

#### Option B — Setup in the Flagsmith Dashboard
1. Create a **Multivariate** feature flag named `onboarding_flow_variant` with initial value `control` and one multivariate option `quick_start` at `50%` allocation, then toggle it **Enabled**.
2. Go to **Experimentation → Metrics** and create an **Occurrence** metric (direction: **Up**) for event name `onboarding_completed`.
3. Go to **Experimentation → Experiments**, create an experiment on `onboarding_flow_variant` attached to that metric, and click **Start Experiment**.

### 3. Run the web app
```bash
npm run dev
```

- Open the local URL shown by Vite.
- If `VITE_FLAGSMITH_ENV_KEY` wasn't set in `.env`, you can also paste your Flagsmith Environment Key directly inside the **Experiment Inspector** sidebar (`Connect Live Flagsmith Env Key`), or explore immediately in Local Preview Mode.

### 4. Simulate realistic traffic for Flagsmith Experimentation
Verify locally with `--dry-run`:
```bash
npm run simulate -- --dry-run --users 300
```

Send 300 real exposures (`getExperimentFlag`) and conversion events (`trackEvent`) to your started Flagsmith experiment:
```bash
npm run simulate -- --users 300
```

Wait 1–2 minutes for Flagsmith's managed warehouse to ingest the flushed batch, then open **Experimentation → Experiments** in Flagsmith to view the Bayesian lift, 95% credible interval, and win probability.

### 5. Run unit tests & production build
```bash
npm test
npm run build
```
