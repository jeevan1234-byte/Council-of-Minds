import { useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  AlertCircle,
  Clock3,
  FlaskConical,
  Loader2,
  Plus,
  RefreshCw,
  Server,
  Sparkles,
  X,
} from 'lucide-react';
import type { RequestErrors } from '../../lib/validation';
import {
  CONSTRAINT_MAX,
  constraintError,
  CONTEXT_MAX,
  DECISION_MAX,
  DECISION_MIN,
  MAX_CONSTRAINTS,
} from '../../lib/validation';
import type { HealthStatus } from '../../hooks/useBackendHealth';
import type {
  RateLimitInfo,
  ResponseSource,
  SessionPhase,
} from '../../types/council';
import { cx, formatClock } from '../../lib/council';

export interface ConfigPanelProps {
  decision: string;
  context: string;
  constraints: string[];
  onDecisionChange: (value: string) => void;
  onContextChange: (value: string) => void;
  onConstraintsChange: (value: string[]) => void;
  demoMode: boolean;
  onToggleDemo: () => void;
  errors: RequestErrors;
  phase: SessionPhase;
  source: ResponseSource | null;
  elapsedSeconds: number;
  sessionId: string | null;
  rateLimit: RateLimitInfo | null;
  health: HealthStatus;
  onRecheckHealth: () => void;
  onConvene: () => void;
  onCancel: () => void;
}

function statusCopy(
  phase: SessionPhase,
  source: ResponseSource | null,
): { label: string; tone: 'idle' | 'busy' | 'ok' | 'error'; detail: string } {
  switch (phase) {
    case 'idle':
      return {
        label: 'Standby',
        tone: 'idle',
        detail: 'Describe a decision and convene the council.',
      };
    case 'assembling':
      return source === 'demo'
        ? {
            label: 'Simulating',
            tone: 'busy',
            detail: 'Scripted assembly in progress — no API call is made.',
          }
        : {
            label: 'Request in flight',
            tone: 'busy',
            detail: 'POST /api/debate sent. Waiting for the backend to finish all agents and rounds.',
          };
    case 'preparing':
      return {
        label: 'Response received',
        tone: 'ok',
        detail: 'The complete response is in. Preparing to replay the transcript.',
      };
    case 'replaying':
      return {
        label: 'Replaying transcript',
        tone: 'busy',
        detail: 'Revealing the already-complete transcript turn by turn.',
      };
    case 'verdict':
      return {
        label: 'Complete',
        tone: 'ok',
        detail: 'Verdict is ready. Edit the brief to convene a new council.',
      };
    case 'error':
      return {
        label: 'Failed',
        tone: 'error',
        detail: 'The council did not return a usable result.',
      };
  }
}

const TONE_DOT: Record<string, string> = {
  idle: 'bg-slate-400',
  busy: 'bg-ion-300 dot-pulse',
  ok: 'bg-emerald-300',
  error: 'bg-rose-400',
};

const HEALTH_DOT: Record<HealthStatus, string> = {
  checking: 'bg-slate-400 dot-pulse',
  online: 'bg-emerald-300',
  offline: 'bg-rose-400',
};

const HEALTH_LABEL: Record<HealthStatus, string> = {
  checking: 'Checking backend…',
  online: 'Backend online',
  offline: 'Backend unreachable',
};

export function ConfigPanel({
  decision,
  context,
  constraints,
  onDecisionChange,
  onContextChange,
  onConstraintsChange,
  demoMode,
  onToggleDemo,
  errors,
  phase,
  source,
  elapsedSeconds,
  sessionId,
  rateLimit,
  health,
  onRecheckHealth,
  onConvene,
  onCancel,
}: ConfigPanelProps) {
  const [constraintDraft, setConstraintDraft] = useState('');
  const [constraintMsg, setConstraintMsg] = useState<string | null>(null);

  const replayLocked =
    phase === 'assembling' || phase === 'preparing' || phase === 'replaying';
  const locked = demoMode || replayLocked;
  const busy = replayLocked;
  const status = statusCopy(phase, source);
  const constraintsFull = constraints.length >= MAX_CONSTRAINTS;

  const addConstraint = () => {
    if (locked) return;
    const error = constraintError(constraintDraft, constraints);
    if (error) {
      if (constraintDraft.trim()) setConstraintMsg(error);
      return;
    }
    const value = constraintDraft.trim();
    if (!value) return;
    onConstraintsChange([...constraints, value]);
    setConstraintDraft('');
    setConstraintMsg(null);
  };

  const handleConstraintKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      addConstraint();
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    onConvene();
  };

  return (
    <section className="glass flex flex-col rounded-3xl p-4 sm:p-5" aria-labelledby="brief-heading">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow">The Brief</p>
          <h2 id="brief-heading" className="mt-1.5 font-display text-xl font-semibold tracking-[-0.02em] text-white">
            Shape the question
          </h2>
        </div>
        <span className="mt-0.5 inline-flex h-9 w-9 flex-none items-center justify-center rounded-xl border border-ion-400/25 bg-ion-500/10 text-ion-300">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>

      {/* Demo Mode switch */}
      <div
        className={cx(
          'mt-4 rounded-2xl border p-3 transition-colors duration-300',
          demoMode
            ? 'border-amber-300/35 bg-amber-300/[0.08]'
            : 'border-white/[0.08] bg-white/[0.025]',
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <FlaskConical
              className={cx('h-4 w-4 flex-none', demoMode ? 'text-amber-300' : 'text-slate-400')}
              aria-hidden="true"
            />
            <label htmlFor="demo-mode-switch" className="cursor-pointer text-sm font-semibold text-slate-100">
              Demo Mode
            </label>
          </div>
          <button
            id="demo-mode-switch"
            type="button"
            role="switch"
            aria-checked={demoMode}
            aria-label="Demo Mode — use the scripted simulated council"
            onClick={onToggleDemo}
            className={cx(
              'relative inline-flex h-6 w-11 flex-none items-center rounded-full border transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ion-300',
              demoMode
                ? 'border-amber-200/60 bg-amber-400'
                : 'border-white/15 bg-white/10',
            )}
          >
            <span
              className={cx(
                'block h-4.5 w-4.5 rounded-full bg-white shadow transition-transform duration-200',
                demoMode ? 'translate-x-[22px]' : 'translate-x-[3px]',
              )}
              style={{ width: 18, height: 18 }}
              aria-hidden="true"
            />
          </button>
        </div>
        <p className="mt-2 text-[12px] leading-relaxed text-slate-400">
          {demoMode
            ? 'Scripted brief & responses. No API call is made and no live data is mixed in.'
            : 'Off — the council runs live through POST /api/debate. Turn on to explore without a backend.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-4 flex flex-col gap-4">
        {/* Decision */}
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="decision-input" className="text-[13px] font-semibold text-slate-200">
              Decision
              <span className="ml-0.5 text-rose-300" aria-hidden="true">*</span>
            </label>
            <span
              className={cx(
                'font-mono text-[10px] tabular-nums',
                decision.length > DECISION_MAX ? 'text-rose-300' : 'text-slate-500',
              )}
            >
              {decision.length.toLocaleString()} / {DECISION_MAX.toLocaleString()}
            </span>
          </div>
          <textarea
            id="decision-input"
            name="decision"
            rows={3}
            className="field-input mt-1.5 resize-y"
            placeholder="e.g. Should I leave my stable job to bootstrap a product?"
            value={decision}
            readOnly={demoMode}
            disabled={replayLocked}
            onChange={(event) => onDecisionChange(event.target.value)}
            aria-invalid={Boolean(errors.decision)}
            aria-describedby={errors.decision ? 'decision-error decision-hint' : 'decision-hint'}
            aria-required="true"
          />
          {errors.decision ? (
            <p id="decision-error" role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-rose-300">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 flex-none" aria-hidden="true" />
              {errors.decision}
            </p>
          ) : (
            <p id="decision-hint" className="mt-1.5 text-[11.5px] leading-relaxed text-slate-500">
              {demoMode
                ? 'The Demo brief is fixed to the scripted scenario.'
                : `At least ${DECISION_MIN} characters. Be specific — the council answers exactly what you ask.`}
            </p>
          )}
        </div>

        {/* Context */}
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="context-input" className="text-[13px] font-semibold text-slate-200">
              Context <span className="font-normal text-slate-500">(optional)</span>
            </label>
            <span
              className={cx(
                'font-mono text-[10px] tabular-nums',
                context.length > CONTEXT_MAX ? 'text-rose-300' : 'text-slate-500',
              )}
            >
              {context.length.toLocaleString()} / {CONTEXT_MAX.toLocaleString()}
            </span>
          </div>
          <textarea
            id="context-input"
            name="context"
            rows={4}
            className="field-input mt-1.5 resize-y"
            placeholder="Your situation, resources, timeline, what you've already tried…"
            value={context}
            readOnly={demoMode}
            disabled={replayLocked}
            onChange={(event) => onContextChange(event.target.value)}
            aria-invalid={Boolean(errors.context)}
            aria-describedby={errors.context ? 'context-error' : undefined}
          />
          {errors.context && (
            <p id="context-error" role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-rose-300">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 flex-none" aria-hidden="true" />
              {errors.context}
            </p>
          )}
        </div>

        {/* Constraints */}
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="constraint-input" className="text-[13px] font-semibold text-slate-200">
              Constraints <span className="font-normal text-slate-500">(optional)</span>
            </label>
            <span className="font-mono text-[10px] tabular-nums text-slate-500">
              {constraints.length} / {MAX_CONSTRAINTS}
            </span>
          </div>

          {constraints.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Added constraints">
              {constraints.map((constraint, index) => (
                <li
                  key={`${constraint}-${index}`}
                  className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.045] py-1 pl-2.5 pr-1 text-xs text-slate-200"
                >
                  <span className="break-words">{constraint}</span>
                  <button
                    type="button"
                    onClick={() => onConstraintsChange(constraints.filter((_, i) => i !== index))}
                    disabled={locked}
                    className="grid h-5 w-5 flex-none place-items-center rounded-md text-slate-400 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label={`Remove constraint: ${constraint}`}
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-2 flex gap-2">
            <input
              id="constraint-input"
              name="constraint"
              type="text"
              className="field-input min-w-0 flex-1"
              placeholder={constraintsFull ? 'Limit reached' : 'e.g. Budget capped at ₹10,000'}
              value={constraintDraft}
              maxLength={CONSTRAINT_MAX + 40}
              readOnly={demoMode}
              disabled={locked || constraintsFull}
              onChange={(event) => {
                setConstraintDraft(event.target.value);
                if (constraintMsg) setConstraintMsg(null);
              }}
              onKeyDown={handleConstraintKey}
              aria-invalid={Boolean(constraintMsg || errors.constraints)}
              aria-describedby={constraintMsg ? 'constraint-error' : errors.constraints ? 'constraints-error' : 'constraint-hint'}
            />
            <button
              type="button"
              className="btn btn-ghost btn-sm flex-none px-3"
              onClick={addConstraint}
              disabled={locked || constraintsFull || !constraintDraft.trim()}
              aria-label="Add constraint"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Add</span>
            </button>
          </div>
          {constraintMsg ? (
            <p id="constraint-error" role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-rose-300">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 flex-none" aria-hidden="true" />
              {constraintMsg}
            </p>
          ) : errors.constraints ? (
            <p id="constraints-error" role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-rose-300">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 flex-none" aria-hidden="true" />
              {errors.constraints}
            </p>
          ) : (
            <p id="constraint-hint" className="mt-1.5 text-[11.5px] leading-relaxed text-slate-500">
              {demoMode
                ? 'The Demo constraints are fixed to the scripted scenario.'
                : `Things that cannot change — up to ${MAX_CONSTRAINTS}, ${CONSTRAINT_MAX} characters each. Press Enter to add.`}
            </p>
          )}
        </div>

        {/* Primary action */}
        <div className="mt-1 flex flex-col gap-2">
          <button
            type="submit"
            className={cx('btn w-full py-3', demoMode ? 'btn-demo' : 'btn-primary')}
            disabled={busy}
          >
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                {phase === 'assembling'
                  ? demoMode
                    ? 'Simulating…'
                    : `Awaiting backend… ${formatClock(elapsedSeconds)}`
                  : phase === 'preparing'
                    ? 'Preparing replay…'
                    : 'Replaying…'}
              </>
            ) : demoMode ? (
              <>
                <FlaskConical className="h-4 w-4" aria-hidden="true" />
                Run Simulated Council
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {phase === 'verdict' ? 'Convene a New Council' : 'Convene the Council'}
              </>
            )}
          </button>

          {busy && (
            <button type="button" className="btn btn-danger w-full" onClick={onCancel}>
              <X className="h-4 w-4" aria-hidden="true" />
              {phase === 'assembling' && !demoMode
                ? 'Cancel Request'
                : source === 'demo'
                  ? 'Stop Demo'
                  : 'Cancel Session'}
            </button>
          )}

          {phase === 'idle' && !demoMode && health === 'offline' && (
            <p className="flex items-start gap-1.5 text-[11.5px] leading-relaxed text-amber-200/85">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 flex-none" aria-hidden="true" />
              The backend health check failed. Convening may fail — or switch on Demo Mode to
              explore the room without a server.
            </p>
          )}
        </div>
      </form>

      {/* Session status */}
      <div className="mt-5 border-t border-white/[0.07] pt-4">
        <p className="eyebrow">Session Status</p>
        <div className="mt-2.5 rounded-2xl border border-white/[0.07] bg-black/25 p-3">
          <div className="flex items-center gap-2">
            <span className={cx('dot', TONE_DOT[status.tone])} aria-hidden="true" />
            <p className="text-[13px] font-semibold text-slate-100">{status.label}</p>
            {phase === 'assembling' && (
              <span className="ml-auto inline-flex items-center gap-1 font-mono text-[10px] tabular-nums text-slate-400">
                <Clock3 className="h-3 w-3" aria-hidden="true" />
                {formatClock(elapsedSeconds)}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-400">{status.detail}</p>

          <dl className="mt-3 space-y-1.5 border-t border-white/[0.06] pt-2.5 font-mono text-[10px] uppercase tracking-[0.08em]">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-500">Mode</dt>
              <dd className={demoMode || source === 'demo' ? 'text-amber-300' : 'text-slate-300'}>
                {demoMode || source === 'demo' ? 'Demo · simulated' : 'Live backend'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-500">Source</dt>
              <dd className="truncate normal-case tracking-normal text-slate-300">
                {demoMode || source === 'demo' ? 'Scripted in browser' : 'POST /api/debate'}
              </dd>
            </div>
            {sessionId && (
              <div className="flex items-start justify-between gap-3">
                <dt className="flex-none text-slate-500">Session</dt>
                <dd className="min-w-0 break-all text-right normal-case tracking-normal text-slate-300">
                  {sessionId}
                </dd>
              </div>
            )}
            {rateLimit && (rateLimit.remaining !== null || rateLimit.limit !== null) && (
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500">Rate limit</dt>
                <dd className="text-slate-300">
                  {rateLimit.remaining ?? '?'} / {rateLimit.limit ?? '?'} left
                </dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      {/* Backend probe */}
      <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <Server className="h-3.5 w-3.5 flex-none text-slate-500" aria-hidden="true" />
          <span className="flex items-center gap-1.5 text-[11.5px] text-slate-400">
            <span className={cx('h-1.5 w-1.5 flex-none rounded-full', HEALTH_DOT[health])} aria-hidden="true" />
            {HEALTH_LABEL[health]}
          </span>
        </div>
        <button
          type="button"
          onClick={onRecheckHealth}
          className="grid h-7 w-7 flex-none place-items-center rounded-lg text-slate-400 transition-colors hover:bg-white/[0.07] hover:text-white"
          aria-label="Re-check backend health"
          title="Re-check backend health"
        >
          <RefreshCw className={cx('h-3.5 w-3.5', health === 'checking' && 'animate-spin')} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
