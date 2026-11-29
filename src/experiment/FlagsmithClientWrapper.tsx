import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createFlagsmithInstance } from '@flagsmith/flagsmith';
import {
  FlagsmithProvider,
  useExperiment,
  useFlagsmith,
  useFlagsmithLoading,
} from '@flagsmith/flagsmith/react';
import {
  CONVERSION_EVENT_NAME,
  EXPERIMENT_FLAG_KEY,
  OnboardingVariant,
  TelemetryLogEntry,
  bucketPreviewVariant,
  generateVisitorId,
  resolveVariantValue,
} from './config';

const STORAGE_ENV_KEY = 'pulseboard_flagsmith_env_key';
const STORAGE_VISITOR_KEY = 'pulseboard_visitor_id';

export interface ExperimentContextValue {
  mode: 'live' | 'preview';
  envKey: string;
  setEnvKey: (nextKey: string) => void;
  visitorId: string;
  rotateVisitor: () => void;
  variant: OnboardingVariant;
  rawFlagValue: string | null;
  inExperiment: boolean;
  experimentName: string | null;
  isLoading: boolean;
  error: string | null;
  previewOverride: OnboardingVariant | null;
  setPreviewOverride: (variant: OnboardingVariant | null) => void;
  telemetryLog: TelemetryLogEntry[];
  trackOnboardingCompleted: (elapsedSeconds: number, details: Record<string, unknown>) => Promise<void>;
}

const ExperimentStateContext = createContext<ExperimentContextValue | null>(null);

function getInitialEnvKey(): string {
  const fromEnv = (import.meta.env.VITE_FLAGSMITH_ENV_KEY as string | undefined)?.trim();
  if (fromEnv) return fromEnv;
  if (typeof window !== 'undefined') {
    return window.localStorage.getItem(STORAGE_ENV_KEY)?.trim() ?? '';
  }
  return '';
}

function getInitialVisitorId(): string {
  if (typeof window !== 'undefined') {
    const existing = window.localStorage.getItem(STORAGE_VISITOR_KEY)?.trim();
    if (existing) return existing;
    const created = generateVisitorId();
    window.localStorage.setItem(STORAGE_VISITOR_KEY, created);
    return created;
  }
  return 'visitor_default';
}

interface InnerBridgeProps {
  mode: 'live' | 'preview';
  envKey: string;
  setEnvKey: (nextKey: string) => void;
  visitorId: string;
  rotateVisitor: () => void;
  children: React.ReactNode;
}

const ExperimentBridge: React.FC<InnerBridgeProps> = ({
  mode,
  envKey,
  setEnvKey,
  visitorId,
  rotateVisitor,
  children,
}) => {
  const flagsmith = useFlagsmith();
  const loadingState = useFlagsmithLoading();
  const experimentFlag = useExperiment(EXPERIMENT_FLAG_KEY);

  const [previewOverride, setPreviewOverride] = useState<OnboardingVariant | null>(null);
  const [telemetryLog, setTelemetryLog] = useState<TelemetryLogEntry[]>([]);
  const lastLoggedExposureRef = useRef<string | null>(null);

  const appendLog = useCallback((entry: Omit<TelemetryLogEntry, 'id' | 'timestamp'>) => {
    setTelemetryLog((prev) => [
      {
        ...entry,
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toLocaleTimeString(),
      },
      ...prev.slice(0, 24),
    ]);
  }, []);

  // Re-identify whenever visitorId changes in live mode
  useEffect(() => {
    if (mode !== 'live') return;
    if (!flagsmith.initialised) return;
    const currentId = flagsmith.getContext().identity?.identifier;
    if (currentId !== visitorId) {
      void flagsmith.identify(visitorId, { signup_channel: 'web' });
    }
  }, [flagsmith, mode, visitorId]);

  const previewBucket = useMemo(() => bucketPreviewVariant(visitorId), [visitorId]);

  const rawValue = experimentFlag?.value ?? flagsmith.getValue(EXPERIMENT_FLAG_KEY);
  const variant: OnboardingVariant =
    mode === 'live'
      ? resolveVariantValue(rawValue, 'control')
      : previewOverride ?? previewBucket;

  const inExperiment = mode === 'live' ? Boolean(experimentFlag?.experiment?.inExperiment) : true;
  const experimentName =
    mode === 'live'
      ? experimentFlag?.experiment?.name ?? null
      : 'Onboarding Flow Optimization (Local Preview)';

  // Mirror exposure events into the visible inspector log
  useEffect(() => {
    if (mode === 'live' && loadingState?.isFetching) return;
    const key = `${mode}:${visitorId}:${variant}:${inExperiment}`;
    if (lastLoggedExposureRef.current === key) return;
    lastLoggedExposureRef.current = key;

    appendLog({
      source: mode === 'live' ? 'flagsmith-sdk' : 'preview-mode',
      event: '$flag_exposure',
      identifier: visitorId,
      variant,
      inExperiment,
      value: variant,
      metadata: {
        feature: EXPERIMENT_FLAG_KEY,
        experiment: experimentName ?? 'unattached',
      },
    });
  }, [appendLog, experimentName, inExperiment, loadingState?.isFetching, mode, variant, visitorId]);

  const trackOnboardingCompleted = useCallback(
    async (elapsedSeconds: number, details: Record<string, unknown>) => {
      const metadata = {
        variant,
        ...details,
      };
      if (mode === 'live' && flagsmith.eventsEnabled) {
        flagsmith.trackEvent(CONVERSION_EVENT_NAME, {
          identifier: visitorId,
          value: elapsedSeconds,
          metadata,
        });
        await flagsmith.flushEvents();
      }
      appendLog({
        source: mode === 'live' ? 'flagsmith-sdk' : 'preview-mode',
        event: CONVERSION_EVENT_NAME,
        identifier: visitorId,
        variant,
        inExperiment,
        value: elapsedSeconds,
        metadata,
      });
    },
    [appendLog, flagsmith, inExperiment, mode, variant, visitorId]
  );

  const sdkError = loadingState?.error?.message ?? null;

  const contextValue = useMemo<ExperimentContextValue>(
    () => ({
      mode,
      envKey,
      setEnvKey,
      visitorId,
      rotateVisitor,
      variant,
      rawFlagValue: rawValue != null ? String(rawValue) : null,
      inExperiment,
      experimentName,
      isLoading: Boolean(loadingState?.isLoading || loadingState?.isFetching),
      error: sdkError,
      previewOverride,
      setPreviewOverride,
      telemetryLog,
      trackOnboardingCompleted,
    }),
    [
      envKey,
      experimentName,
      inExperiment,
      loadingState?.isFetching,
      loadingState?.isLoading,
      mode,
      previewOverride,
      rawValue,
      rotateVisitor,
      sdkError,
      setEnvKey,
      telemetryLog,
      trackOnboardingCompleted,
      variant,
      visitorId,
    ]
  );

  return (
    <ExperimentStateContext.Provider value={contextValue}>
      {children}
    </ExperimentStateContext.Provider>
  );
};

export const AppExperimentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [envKey, setEnvKeyState] = useState<string>(getInitialEnvKey);
  const [visitorId, setVisitorId] = useState<string>(getInitialVisitorId);

  const setEnvKey = useCallback((nextKey: string) => {
    const trimmed = nextKey.trim();
    if (typeof window !== 'undefined') {
      if (trimmed) {
        window.localStorage.setItem(STORAGE_ENV_KEY, trimmed);
      } else {
        window.localStorage.removeItem(STORAGE_ENV_KEY);
      }
    }
    setEnvKeyState(trimmed);
  }, []);

  const rotateVisitor = useCallback(() => {
    const nextId = generateVisitorId();
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_VISITOR_KEY, nextId);
    }
    setVisitorId(nextId);
  }, []);

  const mode: 'live' | 'preview' = envKey ? 'live' : 'preview';

  const flagsmithInstance = useMemo(() => createFlagsmithInstance(), [envKey]);

  const apiUrl =
    (import.meta.env.VITE_FLAGSMITH_API_URL as string | undefined)?.trim() ||
    'https://edge.api.flagsmith.com/api/v1/';

  const options = useMemo(() => {
    if (mode === 'live') {
      return {
        environmentID: envKey,
        api: apiUrl,
        identity: visitorId,
        traits: { signup_channel: 'web' },
        enableEvents: true,
        eventProcessorConfig: {
          flushInterval: 2000,
        },
        defaultFlags: {
          [EXPERIMENT_FLAG_KEY]: {
            enabled: true,
            value: 'control',
          },
        },
      };
    }

    return {
      environmentID: 'preview-mode',
      preventFetch: true,
      identity: visitorId,
      defaultFlags: {
        [EXPERIMENT_FLAG_KEY]: {
          enabled: true,
          value: bucketPreviewVariant(visitorId),
        },
      },
    };
  }, [apiUrl, envKey, mode, visitorId]);

  return (
    <FlagsmithProvider
      key={envKey || 'preview'}
      flagsmith={flagsmithInstance}
      options={options}
    >
      <ExperimentBridge
        mode={mode}
        envKey={envKey}
        setEnvKey={setEnvKey}
        visitorId={visitorId}
        rotateVisitor={rotateVisitor}
      >
        {children}
      </ExperimentBridge>
    </FlagsmithProvider>
  );
};

export function useOnboardingExperiment(): ExperimentContextValue {
  const ctx = useContext(ExperimentStateContext);
  if (!ctx) {
    throw new Error('useOnboardingExperiment must be used inside AppExperimentProvider');
  }
  return ctx;
}
