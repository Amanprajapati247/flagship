import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  KeyRound,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  CONVERSION_EVENT_NAME,
  EXPERIMENT_FLAG_KEY,
  OnboardingVariant,
} from '../experiment/config';
import { useOnboardingExperiment } from '../experiment/FlagsmithClientWrapper';

export const ExperimentInspector: React.FC<{ onResetFlow: () => void }> = ({ onResetFlow }) => {
  const {
    mode,
    envKey,
    setEnvKey,
    visitorId,
    rotateVisitor,
    variant,
    rawFlagValue,
    inExperiment,
    experimentName,
    isLoading,
    error,
    previewOverride,
    setPreviewOverride,
    telemetryLog,
  } = useOnboardingExperiment();

  const [showKeyForm, setShowKeyForm] = useState(false);
  const [draftKey, setDraftKey] = useState(envKey);

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    setEnvKey(draftKey);
    setShowKeyForm(false);
    onResetFlow();
  };

  return (
    <aside className="inspector-panel" aria-label="Flagsmith Experiment Inspector">
      <div className="inspector-header">
        <div className="inspector-title">
          <FlaskConical size={16} />
          <span>Flagsmith Experiment Inspector</span>
        </div>
        <span className={`mode-badge ${mode === 'live' ? 'live' : 'preview'}`}>
          {mode === 'live' ? 'Flagsmith Cloud Live' : 'Local Preview Mode'}
        </span>
      </div>

      <div className="inspector-section">
        <div className="kv-row">
          <span className="kv-key">Flag Key</span>
          <code className="mono">{EXPERIMENT_FLAG_KEY}</code>
        </div>
        <div className="kv-row">
          <span className="kv-key">Metric Event</span>
          <code className="mono">{CONVERSION_EVENT_NAME}</code>
        </div>
        <div className="kv-row">
          <span className="kv-key">Visitor Identity</span>
          <div className="inline-actions">
            <code className="mono">{visitorId}</code>
            <button
              type="button"
              className="icon-btn"
              title="Generate new visitor identity"
              onClick={() => {
                rotateVisitor();
                onResetFlow();
              }}
            >
              <RefreshCw size={13} />
            </button>
          </div>
        </div>
        <div className="kv-row">
          <span className="kv-key">Assigned Variant</span>
          <code className={`mono variant-tag ${variant}`}>{variant}</code>
        </div>
        {mode === 'live' && (
          <>
            <div className="kv-row">
              <span className="kv-key">Raw Server Value</span>
              <code className="mono">{rawFlagValue ?? 'null'}</code>
            </div>
            <div className="kv-row">
              <span className="kv-key">Experiment Enrolled</span>
              <span className="status-inline">
                {inExperiment ? (
                  <>
                    <CheckCircle2 size={13} className="text-green" />
                    <span>{experimentName ?? 'Active'}</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle size={13} className="text-amber" />
                    <span>Not started / unattached</span>
                  </>
                )}
              </span>
            </div>
          </>
        )}
      </div>

      {isLoading && <div className="inspector-note">Fetching flags from Flagsmith…</div>}
      {error && <div className="inspector-error">SDK error: {error}</div>}

      {mode === 'preview' && (
        <div className="inspector-section">
          <div className="section-heading">
            <SlidersHorizontal size={13} />
            <span>Preview Variant Switcher</span>
          </div>
          <div className="switcher-group">
            <button
              type="button"
              className={`switch-btn ${previewOverride === null ? 'active' : ''}`}
              onClick={() => {
                setPreviewOverride(null);
                onResetFlow();
              }}
            >
              Auto Bucket
            </button>
            {(['control', 'quick_start'] as OnboardingVariant[]).map((opt) => (
              <button
                key={opt}
                type="button"
                className={`switch-btn ${previewOverride === opt ? 'active' : ''}`}
                onClick={() => {
                  setPreviewOverride(opt);
                  onResetFlow();
                }}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="inspector-section">
        <button
          type="button"
          className="btn-outline full-width"
          onClick={() => {
            setDraftKey(envKey);
            setShowKeyForm((prev) => !prev);
          }}
        >
          <KeyRound size={14} />
          <span>{envKey ? 'Update Flagsmith Environment Key' : 'Connect Live Flagsmith Env Key'}</span>
        </button>

        {showKeyForm && (
          <form onSubmit={handleSaveKey} className="key-form">
            <input
              type="text"
              placeholder="Paste Flagsmith Client-Side Env Key"
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
            />
            <div className="key-form-actions">
              <button type="submit" className="btn-primary small">
                Apply Key
              </button>
              {envKey && (
                <button
                  type="button"
                  className="btn-ghost small"
                  onClick={() => {
                    setDraftKey('');
                    setEnvKey('');
                    setShowKeyForm(false);
                    onResetFlow();
                  }}
                >
                  Disconnect
                </button>
              )}
            </div>
          </form>
        )}
      </div>

      <div className="inspector-section">
        <div className="section-heading">
          <Activity size={13} />
          <span>Live SDK Event Stream ({telemetryLog.length})</span>
        </div>
        <div className="event-stream">
          {telemetryLog.map((item) => (
            <div key={item.id} className="event-item">
              <div className="event-top">
                <code className="mono event-name">{item.event}</code>
                <span className="event-time">{item.timestamp}</span>
              </div>
              <div className="event-meta mono">
                id={item.identifier} • variant={item.variant}
                {item.value !== undefined ? ` • value=${String(item.value)}` : ''}
              </div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
};
