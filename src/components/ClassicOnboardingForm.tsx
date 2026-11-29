import React, { useState } from 'react';
import { ArrowRight, Building2, CheckCircle2, ClipboardList, Layers, Mail, User, Users } from 'lucide-react';

export interface ActivationPayload {
  email: string;
  workspaceName: string;
  template: string;
  fieldsFilled: number;
}

interface ClassicOnboardingFormProps {
  onComplete: (payload: ActivationPayload) => Promise<void>;
  isSubmitting: boolean;
}

const TEAM_SIZES = ['Just me (1)', '2–10 engineers', '11–50 engineers', '51–250 engineers', '250+ enterprise'];
const ROLES = ['Software Engineer', 'Tech Lead / Staff', 'Product Manager', 'Engineering Manager', 'DevOps / SRE'];
const STACKS = ['React + Node.js', 'Next.js + Postgres', 'Python + FastAPI', 'Go Microservices', 'Java / Spring Boot'];

export const ClassicOnboardingForm: React.FC<ClassicOnboardingFormProps> = ({
  onComplete,
  isSubmitting,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [teamSize, setTeamSize] = useState('');
  const [role, setRole] = useState('');
  const [stack, setStack] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const completedCount = [fullName, email, workspaceName, teamSize, role, stack].filter(
    (v) => v.trim().length > 0
  ).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (completedCount < 6 || !email.includes('@')) {
      setValidationError('Please complete all 6 required setup fields with a valid work email.');
      return;
    }
    setValidationError(null);
    await onComplete({
      email: email.trim(),
      workspaceName: workspaceName.trim(),
      template: stack,
      fieldsFilled: 6,
    });
  };

  return (
    <section className="card onboarding-card" aria-label="Classic 6-Field Workspace Setup">
      <div className="variant-pill control-pill">
        <ClipboardList size={14} />
        <span>Variant: control • Classic 6-Field Form</span>
      </div>

      <header className="card-header">
        <h1>Configure your PulseBoard workspace</h1>
        <p className="subtitle">
          Complete your full organization profile before initializing telemetry and dashboards.
        </p>
      </header>

      <div className="progress-meter" aria-label="Form completion progress">
        <div className="progress-meta">
          <span>Required onboarding fields</span>
          <span className="mono">{completedCount} / 6 completed</span>
        </div>
        <div className="progress-track">
          <div className="progress-fill control-fill" style={{ width: `${(completedCount / 6) * 100}%` }} />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="form-grid" noValidate>
        <div className="form-row-2">
          <label className="field">
            <span className="field-label">
              <User size={14} /> Full name *
            </span>
            <input
              type="text"
              placeholder="Aman Prajapati"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </label>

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
        </div>

        <div className="form-row-2">
          <label className="field">
            <span className="field-label">
              <Building2 size={14} /> Organization / Workspace *
            </span>
            <input
              type="text"
              placeholder="Acme Platform Team"
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
              required
            />
          </label>

          <label className="field">
            <span className="field-label">
              <Users size={14} /> Engineering team size *
            </span>
            <select value={teamSize} onChange={(e) => setTeamSize(e.target.value)} required>
              <option value="">Select team size…</option>
              {TEAM_SIZES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="form-row-2">
          <label className="field">
            <span className="field-label">
              <CheckCircle2 size={14} /> Primary role *
            </span>
            <select value={role} onChange={(e) => setRole(e.target.value)} required>
              <option value="">Select your role…</option>
              {ROLES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span className="field-label">
              <Layers size={14} /> Primary stack *
            </span>
            <select value={stack} onChange={(e) => setStack(e.target.value)} required>
              <option value="">Select stack…</option>
              {STACKS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        </div>

        {validationError && (
          <div className="alert-error" role="alert">
            {validationError}
          </div>
        )}

        <div className="form-actions">
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              setFullName('Aman Prajapati');
              setEmail('aman@pulseboard.dev');
              setWorkspaceName('PulseBoard Core');
              setTeamSize('11–50 engineers');
              setRole('Tech Lead / Staff');
              setStack('React + Node.js');
              setValidationError(null);
            }}
          >
            Autofill sample values
          </button>

          <button type="submit" className="btn-primary" disabled={isSubmitting}>
            <span>{isSubmitting ? 'Creating workspace…' : 'Create & Launch Workspace'}</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </form>
    </section>
  );
};
