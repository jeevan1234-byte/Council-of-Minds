import { useEffect, useMemo, useRef } from 'react';
import {
  AlertOctagon,
  CheckCheck,
  FastForward,
  FlaskConical,
  Gauge,
  Info,
  Loader2,
  MessagesSquare,
  Radio,
} from 'lucide-react';
import { usePrefersReducedMotion } from '../../hooks/useElapsed';
import {
  cx,
  kindsInRound,
  roundTitle,
  roundsOf,
} from '../../lib/council';
import type {
  DebateResponse,
  ResponseSource,
  SessionPhase,
} from '../../types/council';
import { RoundDivider } from './RoundDivider';
import { TranscriptMessage } from './TranscriptMessage';

export interface DebateTranscriptProps {
  phase: SessionPhase;
  source: ResponseSource | null;
  response: DebateResponse | null;
  replayIndex: number;
  speed: number;
  onCycleSpeed: () => void;
  onSkip: () => void;
}

const ROUND_HINTS = [
  { label: 'Openings', note: 'Each agent commits to a position' },
  { label: 'Challenges', note: 'Agents attack weak assumptions' },
  { label: 'Rebuttals', note: 'Challenged agents respond' },
];

export function DebateTranscript({
  phase,
  source,
  response,
  replayIndex,
  speed,
  onCycleSpeed,
  onSkip,
}: DebateTranscriptProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const demo = source === 'demo';
  const fullDebate = response?.debate ?? [];
  const total = fullDebate.length;
  const revealed = useMemo(() => fullDebate.slice(0, replayIndex), [fullDebate, replayIndex]);
  const rounds = useMemo(() => roundsOf(revealed), [revealed]);
  const inProgress = phase === 'preparing' || phase === 'replaying';
  const canSkip = inProgress && Boolean(response);

  // Keep the newest revealed turn in view during replay only.
  useEffect(() => {
    if (phase !== 'replaying') return;
    const node = scrollRef.current;
    if (!node) return;
    const frame = window.requestAnimationFrame(() => {
      node.scrollTo({
        top: node.scrollHeight,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [phase, replayIndex, reducedMotion]);

  const statusText =
    phase === 'replaying' && revealed.length > 0
      ? `Showing turn ${revealed.length} of ${total}. ${revealed[revealed.length - 1].speaker}, ${revealed[revealed.length - 1].kind}.`
      : '';

  return (
    <section
      className="room-transcript glass-deep overflow-hidden rounded-3xl"
      aria-label="Debate transcript"
    >
      {/* Header */}
      <div className="flex-none border-b border-white/[0.07] px-4 pb-3 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="eyebrow flex items-center gap-1.5">
              <MessagesSquare className="h-3 w-3 text-ion-300" aria-hidden="true" />
              Transcript
            </p>
            <h2 className="mt-0.5 font-display text-[17px] font-semibold tracking-[-0.015em] text-white sm:text-lg">
              The debate, turn by turn
            </h2>
          </div>
          <div className="flex flex-none flex-col items-end gap-1.5">
            {source === 'demo' ? (
              <span className="badge badge-demo">
                <FlaskConical className="h-3 w-3" aria-hidden="true" />
                Demo · Simulated
              </span>
            ) : source === 'live' ? (
              <span className="badge badge-live">
                <Radio className="h-3 w-3" aria-hidden="true" />
                Live backend
              </span>
            ) : null}
            {total > 0 && (phase === 'replaying' || phase === 'verdict') && (
              <span className="inline-flex items-center gap-1 font-mono text-[10px] tabular-nums text-slate-400">
                {phase === 'verdict' && <CheckCheck className="h-3 w-3 text-emerald-300" aria-hidden="true" />}
                {Math.min(replayIndex, total)} / {total} replayed
              </span>
            )}
          </div>
        </div>

        {/* Honesty notice: replay vs. streaming + demo labelling */}
        {phase !== 'idle' && phase !== 'error' && (
          <div
            className={cx(
              'mt-3 flex items-start gap-2 rounded-xl border px-2.5 py-2 text-[11.5px] leading-relaxed',
              demo
                ? 'border-amber-300/25 bg-amber-300/[0.06] text-amber-100/85'
                : 'border-ion-400/20 bg-ion-500/[0.07] text-slate-300',
            )}
          >
            {demo ? (
              <FlaskConical className="mt-0.5 h-3.5 w-3.5 flex-none text-amber-300" aria-hidden="true" />
            ) : (
              <Info className="mt-0.5 h-3.5 w-3.5 flex-none text-ion-300" aria-hidden="true" />
            )}
            <span>
              {demo ? (
                <>
                  <strong className="font-semibold text-amber-100">Simulated replay.</strong>{' '}
                  Scripted sample turns played locally — not a live AI response.
                </>
              ) : (
                <>
                  <strong className="font-semibold text-slate-100">Replay, not live streaming.</strong>{' '}
                  The backend is non-streaming: it returns the whole transcript at once, then
                  turns play here in order. Nothing is shown before the response arrives.
                </>
              )}
            </span>
          </div>
        )}

        {/* Replay controls */}
        {canSkip && (
          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onCycleSpeed}
              aria-label={`Replay speed ${speed} times. Click to change speed.`}
              title="Change replay speed"
            >
              <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
              Speed {speed}×
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onSkip}
              aria-label="Skip the replay and show the verdict"
              title="Skip the replay and show the verdict"
            >
              <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
              Skip to verdict
            </button>
            {phase === 'replaying' && total > 0 && (
              <div
                className="ml-auto h-1 w-16 overflow-hidden rounded-full bg-white/[0.08] sm:w-24"
                role="progressbar"
                aria-label="Replay progress"
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={Math.min(replayIndex, total)}
              >
                <span
                  className={cx(
                    'block h-full rounded-full transition-[width] duration-500',
                    demo ? 'bg-amber-300' : 'bg-gradient-to-r from-ion-400 to-cyan-300',
                  )}
                  style={{ width: `${total > 0 ? Math.min(100, (revealed.length / total) * 100) : 0}%` }}
                />
              </div>
            )}
          </div>
        )}
        <p className="sr-only" role="status" aria-live="polite">
          {statusText}
        </p>
      </div>

      {/* Body */}
      <div
        ref={scrollRef}
        className="scroll-slim min-h-0 flex-1 overflow-y-auto px-3 py-3"
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-label="Debate messages"
      >
        {phase === 'idle' && (
          <div className="flex h-full flex-col items-center justify-center px-4 py-8 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-white/[0.035] text-ion-200">
              <MessagesSquare className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-base font-semibold text-white">
              Your debate will replay here
            </h3>
            <p className="mt-1.5 max-w-xs text-[12.5px] leading-relaxed text-slate-400">
              Convene the council to see each agent’s opening, who challenges whom, and how
              every challenged agent responds.
            </p>
            <ol className="mt-5 w-full max-w-[280px] space-y-1.5">
              {ROUND_HINTS.map((hint, index) => (
                <li
                  key={hint.label}
                  className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-left"
                >
                  <span className="grid h-5 w-5 flex-none place-items-center rounded-md bg-white/[0.06] font-mono text-[9px] text-slate-400">
                    {index + 1}
                  </span>
                  <span className="text-[12px] font-semibold text-slate-200">{hint.label}</span>
                  <span className="ml-auto text-right text-[11px] text-slate-500">{hint.note}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {(phase === 'assembling' || phase === 'preparing') && (
          <div className="flex h-full flex-col items-center justify-center px-4 py-8 text-center">
            <span
              className={cx(
                'grid h-12 w-12 place-items-center rounded-2xl border',
                demo
                  ? 'border-amber-300/30 bg-amber-300/10 text-amber-200'
                  : 'border-ion-400/25 bg-ion-500/10 text-ion-200',
              )}
            >
              {demo ? (
                <FlaskConical className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              )}
            </span>
            <h3 className="mt-4 font-display text-base font-semibold text-white">
              {phase === 'preparing'
                ? 'Response received — preparing replay'
                : demo
                  ? 'Preparing the simulated transcript'
                  : 'Waiting for the council'}
            </h3>
            <p className="mt-1.5 max-w-xs text-[12.5px] leading-relaxed text-slate-400">
              {demo
                ? 'Demo Mode will replay a scripted sample transcript once simulated assembly finishes.'
                : phase === 'assembling'
                  ? 'The request is in flight. This panel stays empty until the backend returns the complete result — no turns are streamed or invented.'
                  : 'The complete transcript is in hand. The first turn starts replaying in a moment.'}
            </p>
            <div className="mt-5 w-full max-w-[260px] space-y-2" aria-hidden="true">
              {[82, 64, 90, 48].map((width, index) => (
                <div
                  key={width}
                  className="h-2 animate-pulse rounded-full bg-white/[0.06]"
                  style={{ width: `${width}%`, animationDelay: `${index * 140}ms` }}
                />
              ))}
            </div>
          </div>
        )}

        {phase === 'error' && (
          <div className="flex h-full flex-col items-center justify-center px-4 py-8 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-2xl border border-rose-400/25 bg-rose-500/10 text-rose-300">
              <AlertOctagon className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-base font-semibold text-white">
              No transcript available
            </h3>
            <p className="mt-1.5 max-w-xs text-[12.5px] leading-relaxed text-slate-400">
              The request did not return a usable debate. Retry the request, or switch on Demo
              Mode to replay a simulated sample instead.
            </p>
          </div>
        )}

        {(phase === 'replaying' || phase === 'verdict') &&
          (total === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-4 py-8 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-white/[0.035] text-slate-300">
                <MessagesSquare className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-display text-base font-semibold text-white">
                No debate turns were returned
              </h3>
              <p className="mt-1.5 max-w-xs text-[12.5px] leading-relaxed text-slate-400">
                The API returned agents and a verdict without a transcript, so there is nothing
                to replay. The verdict is shown below.
              </p>
            </div>
          ) : revealed.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-4 py-8 text-center">
              <Loader2
                className={cx('h-5 w-5 animate-spin', demo ? 'text-amber-300' : 'text-ion-300')}
                aria-hidden="true"
              />
              <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">
                First turn starting…
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {rounds.map((round) => {
                const items = revealed
                  .map((message, index) => ({ message, index }))
                  .filter((item) => item.message.round === round);
                if (items.length === 0) return null;
                return (
                  <section key={round} aria-label={`Round ${round}`}>
                    <RoundDivider
                      round={round}
                      title={roundTitle(kindsInRound(fullDebate, round))}
                      count={revealed.filter((m) => m.round === round).length}
                    />
                    <div className="mt-2 space-y-2.5">
                      {items.map(({ message, index }) => (
                        <TranscriptMessage
                          key={index}
                          message={message}
                          agents={response?.agents ?? []}
                          index={index}
                          total={total}
                          current={phase === 'replaying' && index === revealed.length - 1}
                        />
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          ))}
      </div>
    </section>
  );
}
