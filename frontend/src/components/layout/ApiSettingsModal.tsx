import { useEffect, useState } from 'react';
import { Check, RotateCcw, Server, X } from 'lucide-react';
import {
  getConfiguredApiBaseUrl,
  getDebateEndpoint,
  getEnvApiBaseUrl,
  saveApiBaseUrlOverride,
} from '../../services/api';

interface ApiSettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export function ApiSettingsModal({ open, onClose }: ApiSettingsModalProps) {
  const [urlInput, setUrlInput] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (open) {
      setUrlInput(getConfiguredApiBaseUrl());
      setSavedNotice(false);
    }
  }, [open]);

  if (!open) return null;

  const envDefault = getEnvApiBaseUrl();

  const handleSave = () => {
    saveApiBaseUrlOverride(urlInput);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleReset = () => {
    saveApiBaseUrlOverride('');
    setUrlInput(envDefault);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-settings-title"
      onClick={onClose}
    >
      <div
        className="glass-panel w-full max-w-xl rounded-2xl p-6 animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-300">
              <Server className="h-5 w-5" />
            </div>
            <div>
              <h2 id="api-settings-title" className="font-display text-lg font-semibold text-white">
                Backend API Configuration
              </h2>
              <p className="text-xs text-slate-400">
                Configure base URL for <code className="font-mono text-cyan-300">POST /api/debate</code>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label htmlFor="api-base-url" className="mb-1.5 block text-xs font-medium text-slate-300">
              API Base URL Override (optional)
            </label>
            <input
              id="api-base-url"
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Leave empty to use Vite proxy (/api/debate)"
              className="input-field font-mono text-xs"
            />
            <p className="mt-1.5 text-[11px] text-slate-500">
              Env default (<code className="font-mono">VITE_API_BASE_URL</code>):{' '}
              <span className="font-mono text-slate-300">{envDefault || '(empty → relative /api)'}</span>
              {' · '}Active endpoint:{' '}
              <span className="font-mono text-cyan-300">{getDebateEndpoint()}</span>
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-obsidian-950/80 p-3.5">
            <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Expected API Contract
            </p>
            <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-slate-300">{`POST /api/debate
Request:  { "decision": "...", "context": "...", "constraints": [] }
Response: {
  "session_id": "...",
  "status": "completed",
  "agents": [ /* 5 AgentAnalysis items */ ],
  "debate": [ /* DebateTurn timeline items */ ],
  "verdict": { /* FinalVerdict object */ }
}`}</pre>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button type="button" onClick={handleReset} className="btn-secondary !py-2 !text-xs">
              <RotateCcw className="h-3.5 w-3.5" />
              Reset to Env
            </button>
            <div className="flex items-center gap-2">
              {savedNotice && (
                <span className="inline-flex items-center gap-1 text-xs text-emerald-300">
                  <Check className="h-3.5 w-3.5" />
                  Saved
                </span>
              )}
              <button type="button" onClick={handleSave} className="btn-primary !py-2 !text-xs">
                Save Endpoint
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
