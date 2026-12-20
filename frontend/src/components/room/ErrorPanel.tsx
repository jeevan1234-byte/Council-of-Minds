import {
  AlertTriangle,
  Clock3,
  Edit3,
  FlaskConical,
  RefreshCw,
  ServerCrash,
  TimerOff,
  WifiOff,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import { useCountdown, usePrefersReducedMotion } from '../../hooks/useElapsed';
import { cx, formatClock } from '../../lib/council';
import type { CouncilErrorInfo } from '../../types/council';

export interface ErrorPanelProps {
  error: CouncilErrorInfo;
  onRetry: () => void;
  onSwitchDemo: () => void;
  onEdit: () => void;
}

function iconFor(code: string): ReactNode {
  if (code === 'network_error') return <WifiOff className="h-5 w-5" aria-hidden="true" />;
  if (code === 'ai_timeout' || code === 'client_timeout') {
    return <TimerOff className="h-5 w-5" aria-hidden="true" />;
  }
  if (code === 'rate_limited') return <Clock3 className="h-5 w-5" aria-hidden="true" />;
  if (code === 'invalid_response' || code === 'invalid_ai_response') {
    return <AlertTriangle className="h-5 w-5" aria-hidden="true" />;
  }
  return <ServerCrash className="h-5 w-5" aria-hidden="true" />;
}

function hintFor(code: string): string {
  switch (code) {
    case 'network_error':
      return 'Start the FastAPI backend, confirm VITE_API_BASE_URL points at it, and make sure this page’s origin is allowed by the backend’s CORS settings — or switch to Demo Mode, which needs no server.';
    case 'rate_limited':
      return 'The debate endpoint allows 10 requests per minute. Wait for the cooldown, then retry.';
    case 'ai_timeout':
    case 'client_timeout':
      return 'The backend computes all five agents and three rounds in one request, which can take a while. Retry in a moment.';
    case 'ai_unavailable':
      return 'The backend could not reach its AI provider. This is not caused by your brief — retry shortly.';
    case 'ai_failure':
    case 'invalid_ai_response':
      return 'The backend reached its AI provider but could not complete a valid debate. Retrying is safe; your brief is still filled in.';
    case 'validation_error':
      return 'The backend rejected part of the request. Check the details above and edit your brief.';
    default:
      return 'Your brief is still in the left panel. Retry the request, edit the brief, or switch to Demo Mode to continue without a backend.';
  }
}

export function ErrorPanel({ error, onRetry, onSwitchDemo, onEdit }: ErrorPanelProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const remaining = useCountdown(error.retryAfterSeconds);
  const cooling = remaining > 0;
  const canRetry = error.canRetry !== false;

  // Bring the explanation and retry controls into view as soon as the request fails.
  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    const timer = window.setTimeout(() => {
      node.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }, 160);
    return () => window.clearTimeout(timer);
  }, [reducedMotion]);

  return (
    <section
      ref={sectionRef}
      role="alert"
      aria-labelledby="error-title"
      className="glass-deep relative scroll-mt-20 overflow-hidden rounded-3xl border-rose-400/25 p-5 sm:p-6"
    >
      <div
        className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-rose-500/12 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-rose-400/70 to-transparent"
        aria-hidden="true"
      />

      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-3.5">
          <span className="grid h-11 w-11 flex-none place-items-center rounded-2xl border border-rose-400/30 bg-rose-500/12 text-rose-300">
            {iconFor(error.code)}
          </span>
          <div className="min-w-0">
            <p className="eyebrow text-rose-200/80">Council request failed</p>
            <h2
              id="error-title"
              className="mt-1 font-display text-xl font-semibold tracking-[-0.015em] text-white sm:text-2xl"
            >
              {error.title}
            </h2>
            <p className="mt-2 max-w-2xl break-words text-sm leading-relaxed text-slate-300">
              {error.message}
            </p>
            <p className="mt-2 max-w-2xl text-[12.5px] leading-relaxed text-slate-400">
              {hintFor(error.code)}
            </p>

            <dl className="mt-3.5 flex flex-wrap gap-1.5 font-mono text-[10px] uppercase tracking-[0.08em]">
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.035] px-2 py-1">
                <dt className="text-slate-500">Code</dt>
                <dd className="normal-case tracking-normal text-slate-200">{error.code}</dd>
              </div>
              {error.status !== undefined && (
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.035] px-2 py-1">
                  <dt className="text-slate-500">HTTP</dt>
                  <dd className="text-slate-200">{error.status}</dd>
                </div>
              )}
              {error.requestId && (
                <div className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.035] px-2 py-1">
                  <dt className="text-slate-500">Request</dt>
                  <dd className="truncate normal-case tracking-normal text-slate-200">
                    {error.requestId}
                  </dd>
                </div>
              )}
            </dl>

            {error.details && error.details.length > 0 && (
              <ul className="mt-3 space-y-1 text-xs leading-relaxed text-rose-100/90">
                {error.details.map((detail, index) => (
                  <li key={`${detail.msg ?? 'detail'}-${index}`} className="flex gap-2">
                    <span className="mt-1.5 h-1 w-1 flex-none rounded-full bg-rose-300" aria-hidden="true" />
                    <span>
                      {detail.loc && detail.loc.length > 0 && (
                        <span className="font-mono text-[10px] text-slate-400">
                          {detail.loc.filter((part) => part !== 'body').join('.')}:{' '}
                        </span>
                      )}
                      {detail.msg}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex flex-none flex-col gap-2 sm:flex-row lg:w-[248px] lg:flex-col">
          {canRetry && (
            <button
              type="button"
              className={cx('btn btn-primary justify-center')}
              onClick={onRetry}
              disabled={cooling}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              {cooling ? `Retry in ${formatClock(remaining)}` : 'Retry Request'}
            </button>
          )}
          <button type="button" className="btn btn-demo justify-center" onClick={onSwitchDemo}>
            <FlaskConical className="h-4 w-4" aria-hidden="true" />
            Switch to Demo Mode
          </button>
          <button type="button" className="btn btn-ghost justify-center" onClick={onEdit}>
            <Edit3 className="h-4 w-4" aria-hidden="true" />
            Edit Brief
          </button>
        </div>
      </div>

      {cooling && (
        <p className="relative mt-4 flex items-center gap-1.5 border-t border-white/[0.07] pt-3 font-mono text-[10px] uppercase tracking-[0.1em] text-amber-200/80">
          <Clock3 className="h-3 w-3" aria-hidden="true" />
          Rate limited — retry unlocks in {formatClock(remaining)}
        </p>
      )}
    </section>
  );
}
