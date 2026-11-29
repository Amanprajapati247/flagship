import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlaskConical, ShieldCheck } from 'lucide-react';
import { ActivationPayload, ClassicOnboardingForm } from './components/ClassicOnboardingForm';
import { QuickStartOnboarding } from './components/QuickStartOnboarding';
import { WorkspaceDashboard } from './components/WorkspaceDashboard';
import { ExperimentInspector } from './components/ExperimentInspector';
import {
  AppExperimentProvider,
  useOnboardingExperiment,
} from './experiment/FlagsmithClientWrapper';

interface CompletionRecord {
  elapsedSeconds: number;
  payload: ActivationPayload;
}

const OnboardingArena: React.FC = () => {
  const { variant, visitorId, rotateVisitor, trackOnboardingCompleted } =
    useOnboardingExperiment();

  const [completion, setCompletion] = useState<CompletionRecord | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const startedAtRef = useRef<number>(Date.now());

  const resetTimer = useCallback(() => {
    startedAtRef.current = Date.now();
    setCompletion(null);
  }, []);

  useEffect(() => {
    startedAtRef.current = Date.now();
  }, [visitorId, variant]);

  const handleComplete = useCallback(
    async (payload: ActivationPayload) => {
      setIsSubmitting(true);
      try {
        const elapsedSeconds = Number(
          Math.max(0.5, (Date.now() - startedAtRef.current) / 1000).toFixed(1)
        );
        await trackOnboardingCompleted(elapsedSeconds, {
          template: payload.template,
          fieldsFilled: payload.fieldsFilled,
        });
        setCompletion({ elapsedSeconds, payload });
      } finally {
        setIsSubmitting(false);
      }
    },
    [trackOnboardingCompleted]
  );

  const handleNextVisitor = useCallback(() => {
    rotateVisitor();
    resetTimer();
  }, [resetTimer, rotateVisitor]);

  return (
    <div className="page-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <FlaskConical size={18} />
          </div>
          <div>
            <span className="brand-name">PulseBoard</span>
            <span className="brand-tag">Flagsmith Experimentation Demo</span>
          </div>
        </div>

        <div className="hypothesis-pill">
          <ShieldCheck size={14} />
          <span>Hypothesis: 2-step quick start + sample preview lifts activation over 6-field form</span>
        </div>
      </header>

      <main className="main-layout">
        <div className="primary-stage">
          {completion ? (
            <WorkspaceDashboard
              variant={variant}
              visitorId={visitorId}
              elapsedSeconds={completion.elapsedSeconds}
              payload={completion.payload}
              onResetAndRotateVisitor={handleNextVisitor}
            />
          ) : variant === 'quick_start' ? (
            <QuickStartOnboarding onComplete={handleComplete} isSubmitting={isSubmitting} />
          ) : (
            <ClassicOnboardingForm onComplete={handleComplete} isSubmitting={isSubmitting} />
          )}
        </div>

        <ExperimentInspector onResetFlow={resetTimer} />
      </main>
    </div>
  );
};

export function App() {
  return (
    <AppExperimentProvider>
      <OnboardingArena />
    </AppExperimentProvider>
  );
}

export default App;
