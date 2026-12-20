import { ArrowLeft, RotateCcw } from 'lucide-react';
import type { ResponseSource, SessionPhase } from '../../types/council';
import { Logo } from '../ui/Logo';

export function RoomHeader({
  source,
  phase,
  demoMode,
  onNewSession,
}: {
  source: ResponseSource | null;
  phase: SessionPhase;
  demoMode: boolean;
  onNewSession: () => void;
}) {
  const simulated = source === 'demo' || (source === null && demoMode);
  const sessionActive = phase !== 'idle';

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-night-950/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3 sm:gap-5">
          <a href="#/" className="rounded-lg" aria-label="Back to the landing page">
            <Logo size={34} showSubtitle={false} />
          </a>
          <span className="hidden h-6 w-px bg-white/10 md:block" aria-hidden="true" />
          <span className="hidden items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500 md:inline-flex">
            <ArrowLeft className="h-3 w-3" aria-hidden="true" />
            Debate Room
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {simulated ? (
            <span className="badge badge-demo" title="Demo Mode uses scripted, simulated data — not a live AI response.">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-300" aria-hidden="true" />
              Demo · Simulated
            </span>
          ) : source === 'live' ? (
            <span className="badge badge-live">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" aria-hidden="true" />
              Live Backend
            </span>
          ) : (
            <span className="badge badge-muted hidden sm:inline-flex">Ready</span>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onNewSession}
            disabled={!sessionActive && !demoMode}
            title="Clear the current session and start fresh"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Session</span>
          </button>
        </div>
      </div>
    </header>
  );
}
