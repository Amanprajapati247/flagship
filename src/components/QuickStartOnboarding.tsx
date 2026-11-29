import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Check,
  Mail,
  Rocket,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { ActivationPayload } from './ClassicOnboardingForm';

interface QuickStartOnboardingProps {
  onComplete: (payload: ActivationPayload) => Promise<void>;
  isSubmitting: boolean;
}

const TEMPLATES = [
  {
    id: 'saas-funnel',
    title: 'SaaS Funnel & Activation',
    metric: '44.2% activation',
    latency: '38ms p95',
    events: '12.4k events/hr',
  },
  {
    id: 'api-latency',
    title: 'API Reliability & SLA',
    metric: '99.97% uptime',
    latency: '24ms p95',
    events: '48.9k req/hr',
  },
  {
    id: 'ai-evals',
    title: 'AI Agent Telemetry',
    metric: '94.1% pass rate',
    latency: '640ms p95',
    events: '3.1k runs/hr',
  },
];

export const QuickStartOnboarding: React.FC<QuickStartOnboardingProps> = ({
  onComplete,
  isSubmitting,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState(TEMPLATES[0].id);
  const [error, setError] = useState<string | null>(null);

  const activeTemplate = TEMPLATES.find((t) => t.id === selectedTemplate) ?? TEMPLATES[0];

  const handleStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid work email to jump into your live preview workspace.');
      return;
    }
    setError(null);
    setStep(2);
  };

  const handleActivate = async () => {
    const domainPart = email.split('@')[1]?.split('.')[0] ?? 'dev';
    const prettyDomain =
      domainPart.toLowerCase() === 'pulseboard'
        ? 'PulseBoard'
        : domainPart.charAt(0).toUpperCase() + domainPart.slice(1);
    const workspaceName = `${prettyDomain} QuickStart`;
    await onComplete({
      email: email.trim(),
      workspaceName,
      template: activeTemplate.title,
      fieldsFilled: 2,
    });
  };

  return (
    <section className="card onboarding-card quickstart-card" aria-label="2-Step Quick Start">
      <div className="variant-pill treatment-pill">
        <Sparkles size={14} />
        <span>Variant: quick_start • 2-Step + Instant Sample Preview</span>
      </div>

      <header className="card-header">
        <h1>See your workspace live in 20 seconds</h1>
        <p className="subtitle">
          Skip heavy forms. Pick a starter telemetry pack and inspect real sample signals immediately.
        </p>
      </header>

      <div className="step-indicator">
        <div className={`step-chip ${step === 1 ? 'active' : 'done'}`}>
          <span>{step > 1 ? <Check size={13} /> : '1'}</span>
          <span>Email & Starter Pack</span>
        </div>
        <div className="step-divider" />
        <div className={`step-chip ${step === 2 ? 'active' : ''}`}>
          <span>2</span>
          <span>Preview & Activate</span>
        </div>
      </div>

      {step === 1 ? (
        <form onSubmit={handleStep1} className="form-grid" noValidate>
          <label className="field">
            <span className="field-label">
              <Mail size={14} /> Work email *
            </span>
            <input
              type="email"
              placeholder="aman@company.dev"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>

          <div className="field">
            <span className="field-label">
              <Zap size={14} /> Choose a sample workspace template
            </span>
            <div className="template-grid">
              {TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  className={`template-card ${selectedTemplate === tpl.id ? 'selected' : ''}`}
                  onClick={() => setSelectedTemplate(tpl.id)}
                >
                  <div className="template-title">{tpl.title}</div>
                  <div className="template-stat">{tpl.metric}</div>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="alert-error" role="alert">
              {error}
            </div>
          )}

          <div className="form-actions">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setEmail('aman@pulseboard.dev');
                setError(null);
              }}
            >
              Use sample email
            </button>
            <button type="submit" className="btn-primary treatment-btn">
              <span>Preview Live Workspace</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </form>
      ) : (
        <div className="preview-stage">
          <div className="sample-banner">
            <Activity size={16} />
            <span>
              Live sample sandbox loaded for <strong>{activeTemplate.title}</strong> ({email})
            </span>
          </div>

          <div className="sample-kpis">
            <div className="kpi-box">
              <span className="kpi-label">Key Outcome</span>
              <strong className="kpi-value">{activeTemplate.metric}</strong>
            </div>
            <div className="kpi-box">
              <span className="kpi-label">Edge Latency</span>
              <strong className="kpi-value">{activeTemplate.latency}</strong>
            </div>
            <div className="kpi-box">
              <span className="kpi-label">Ingest Rate</span>
              <strong className="kpi-value">{activeTemplate.events}</strong>
            </div>
          </div>

          <div className="mini-chart" aria-hidden="true">
            {[38, 46, 42, 58, 63, 71, 78, 84].map((height, idx) => (
              <div key={idx} className="mini-bar-wrap">
                <div className="mini-bar" style={{ height: `${height}%` }} />
              </div>
            ))}
          </div>

          <div className="form-actions">
            <button type="button" className="btn-ghost" onClick={() => setStep(1)}>
              Back
            </button>
            <button
              type="button"
              className="btn-primary treatment-btn"
              onClick={handleActivate}
              disabled={isSubmitting}
            >
              <Rocket size={16} />
              <span>{isSubmitting ? 'Activating…' : 'Activate Workspace Now'}</span>
              <TrendingUp size={15} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
