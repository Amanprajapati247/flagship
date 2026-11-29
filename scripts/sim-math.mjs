/**
 * Deterministic PRNG (Mulberry32) so simulated A/B traffic produces repeatable,
 * explainable datasets for Flagsmith Experimentation validation.
 */
export function createSeededRng(seed = 42) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normalizeVariant(rawValue) {
  if (typeof rawValue === 'string' && rawValue.trim().toLowerCase() === 'quick_start') {
    return 'quick_start';
  }
  return 'control';
}

export function simulateUserOutcome(variant, rng, rates = { control: 0.28, quick_start: 0.54 }) {
  const threshold = variant === 'quick_start' ? rates.quick_start : rates.control;
  const converted = rng() < threshold;
  const baseSeconds = variant === 'quick_start' ? 18 : 68;
  const jitterSeconds = variant === 'quick_start' ? 14 : 34;
  const elapsedSeconds = Number((baseSeconds + rng() * jitterSeconds).toFixed(1));
  return { converted, elapsedSeconds };
}

export function computeSummaryStats(records) {
  const arms = {
    control: { exposures: 0, conversions: 0, totalTime: 0 },
    quick_start: { exposures: 0, conversions: 0, totalTime: 0 },
  };

  for (const row of records) {
    const bucket = arms[row.variant];
    if (!bucket) continue;
    bucket.exposures += 1;
    if (row.converted) {
      bucket.conversions += 1;
      bucket.totalTime += row.elapsedSeconds;
    }
  }

  const controlRate = arms.control.exposures ? arms.control.conversions / arms.control.exposures : 0;
  const quickRate = arms.quick_start.exposures
    ? arms.quick_start.conversions / arms.quick_start.exposures
    : 0;
  const relativeLiftPct = controlRate > 0 ? ((quickRate - controlRate) / controlRate) * 100 : 0;

  return {
    arms: {
      control: {
        ...arms.control,
        ratePct: Number((controlRate * 100).toFixed(2)),
        avgSeconds: arms.control.conversions
          ? Number((arms.control.totalTime / arms.control.conversions).toFixed(1))
          : 0,
      },
      quick_start: {
        ...arms.quick_start,
        ratePct: Number((quickRate * 100).toFixed(2)),
        avgSeconds: arms.quick_start.conversions
          ? Number((arms.quick_start.totalTime / arms.quick_start.conversions).toFixed(1))
          : 0,
      },
    },
    relativeLiftPct: Number(relativeLiftPct.toFixed(1)),
  };
}
