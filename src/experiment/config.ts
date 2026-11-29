export const EXPERIMENT_FLAG_KEY = 'onboarding_flow_variant';
export const CONVERSION_EVENT_NAME = 'onboarding_completed';

export type OnboardingVariant = 'control' | 'quick_start';

export interface VariantMetadata {
  key: OnboardingVariant;
  label: string;
  shortTitle: string;
  description: string;
  fieldCountLabel: string;
}

export const VARIANT_METADATA: Record<OnboardingVariant, VariantMetadata> = {
  control: {
    key: 'control',
    label: 'Control (6-Field Classic Setup)',
    shortTitle: 'Classic 6-Field Form',
    description:
      'Collects full profile, organization, team size, role, and stack upfront before opening the workspace.',
    fieldCountLabel: '6 required fields',
  },
  quick_start: {
    key: 'quick_start',
    label: 'Treatment (2-Step Quick Start)',
    shortTitle: '2-Step Quick Start + Sample Data',
    description:
      'Captures only work email and starter template, then opens a live sample workspace before activation.',
    fieldCountLabel: '2 quick inputs',
  },
};

export interface TelemetryLogEntry {
  id: string;
  timestamp: string;
  source: 'flagsmith-sdk' | 'preview-mode';
  event: string;
  identifier: string;
  variant: OnboardingVariant;
  inExperiment: boolean;
  value?: string | number | boolean | null;
  metadata?: Record<string, unknown>;
}

/**
 * Compute a deterministic 32-bit FNV-1a hash so local preview bucketing
 * assigns a stable variant per visitor ID before a Flagsmith key is added.
 */
export function fnv1aHash(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function bucketPreviewVariant(visitorId: string): OnboardingVariant {
  return fnv1aHash(`${EXPERIMENT_FLAG_KEY}:${visitorId}`) % 2 === 0
    ? 'control'
    : 'quick_start';
}

export function resolveVariantValue(rawValue: unknown, fallback: OnboardingVariant = 'control'): OnboardingVariant {
  if (typeof rawValue === 'string') {
    const normalized = rawValue.trim().toLowerCase();
    if (normalized === 'quick_start' || normalized === 'treatment' || normalized === 'variant_b') {
      return 'quick_start';
    }
    if (normalized === 'control' || normalized === 'classic') {
      return 'control';
    }
  }
  return fallback;
}

export function generateVisitorId(): string {
  const suffix = Math.random().toString(36).slice(2, 8);
  return `visitor_${suffix}`;
}
