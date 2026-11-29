import React from 'react';
import { CheckCircle2, Clock, Flag, RefreshCw, Sparkles } from 'lucide-react';
import { CONVERSION_EVENT_NAME, OnboardingVariant, VARIANT_METADATA } from '../experiment/config';
import { ActivationPayload } from './ClassicOnboardingForm';

interface WorkspaceDashboardProps {
  variant: OnboardingVariant;
  visitorId: string;
  elapsedSeconds: number;
  payload: ActivationPayload;
  onResetAndRotateVisitor: () => void;
}

export const WorkspaceDashboard: React.FC<WorkspaceDashboardProps> = ({
  variant,
  visitorId,
  elapsedSeconds,
  payload,
  onResetAndRotateVisitor,
}) => {
  const meta = VARIANT_METADATA[variant];

  return (
    <section className="card workspace-card" aria-label="Activated Workspace">
      <div className="success-header">
        <div className="success-icon">
          <CheckCircle2 size={28} />
        </div>
        <div>
          <span className="eyebrow">Conversion Event Tracked • {CONVERSION_EVENT_NAME}</span>
          <h1>{payload.workspaceName} is live!</h1>
          <p className="subtitle">
            Flagsmith recorded the conversion event for <code className="mono">{visitorId}</code>.
          </p>
        </div>
      </div>

      <div className="summary-grid">
        <div className="summary-tile">
          <span className="tile-label">
            <Flag size={14} /> Experiment Variant
          </span>
          <strong className="mono">{variant}</strong>
          <small>{meta.shortTitle}</small>
        </div>

        <div className="summary-tile">
          <span className="tile-label">
            <Clock size={14} /> Time to Activate
          </span>
          <strong className="mono">{elapsedSeconds.toFixed(1)}s</strong>
          <small>{payload.fieldsFilled} user inputs required</small>
        </div>

        <div className="summary-tile">
          <span className="tile-label">
            <Sparkles size={14} /> Template / Stack
          </span>
          <strong>{payload.template}</strong>
          <small>{payload.email}</small>
        </div>
      </div>

      <div className="workspace-callout">
        <p>
          Want to see another user get bucketed by Flagsmith? Generate a fresh visitor identity to
          re-evaluate <code className="mono">onboarding_flow_variant</code> and compare the experience.
        </p>
        <button type="button" className="btn-primary" onClick={onResetAndRotateVisitor}>
          <RefreshCw size={15} />
          <span>Simulate Next Visitor</span>
        </button>
      </div>
    </section>
  );
};
