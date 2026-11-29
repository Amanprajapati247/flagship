import { describe, expect, it } from 'vitest';
import {
  bucketPreviewVariant,
  fnv1aHash,
  resolveVariantValue,
} from '../config';
import {
  computeSummaryStats,
  createSeededRng,
  normalizeVariant,
  simulateUserOutcome,
} from '../../../scripts/sim-math.mjs';

describe('Flagsmith experiment configuration helpers', () => {
  it('deterministically hashes and buckets visitor IDs into control or quick_start', () => {
    const first = bucketPreviewVariant('visitor_alpha_1');
    const second = bucketPreviewVariant('visitor_alpha_1');
    expect(first).toBe(second);
    expect(['control', 'quick_start']).toContain(first);
    expect(fnv1aHash('onboarding_flow_variant:a')).not.toBe(
      fnv1aHash('onboarding_flow_variant:b')
    );
  });

  it('normalizes raw Flagsmith multivariate values with safe control fallback', () => {
    expect(resolveVariantValue('quick_start')).toBe('quick_start');
    expect(resolveVariantValue('QUICK_START')).toBe('quick_start');
    expect(resolveVariantValue('control')).toBe('control');
    expect(resolveVariantValue(null, 'control')).toBe('control');
    expect(resolveVariantValue(undefined, 'quick_start')).toBe('quick_start');
    expect(normalizeVariant('quick_start')).toBe('quick_start');
    expect(normalizeVariant('unknown')).toBe('control');
  });
});

describe('Traffic simulator deterministic math', () => {
  it('generates repeatable conversion statistics showing positive lift for quick_start', () => {
    const rng = createSeededRng(42);
    const records = [];
    for (let i = 0; i < 300; i += 1) {
      const variant = i % 2 === 0 ? 'control' : 'quick_start';
      const outcome = simulateUserOutcome(variant, rng);
      records.push({ variant, ...outcome });
    }

    const summary = computeSummaryStats(records);
    expect(summary.arms.control.exposures).toBe(150);
    expect(summary.arms.quick_start.exposures).toBe(150);
    expect(summary.arms.quick_start.ratePct).toBeGreaterThan(summary.arms.control.ratePct);
    expect(summary.relativeLiftPct).toBeGreaterThan(0);
    expect(summary.arms.quick_start.avgSeconds).toBeLessThan(summary.arms.control.avgSeconds);
  });
});
