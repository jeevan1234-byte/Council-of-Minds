import { useId, type CSSProperties } from 'react';
import { motion } from 'framer-motion';
import { Check, FlaskConical, Loader2, ShieldCheck, X } from 'lucide-react';
import { AGENT_META, ROLE_ORDER } from '../../config/agents';
import { accentVars, cx, formatClock, kindsInRound, roundsOf } from '../../lib/council';
import type {
  AgentRole,
  DebateResponse,
  ResponseSource,
  SessionPhase,
} from '../../types/council';
import { AgentAvatar } from '../ui/AgentAvatar';
import { LogoMark } from '../ui/Logo';

const SEAT_ANGLES: Record<AgentRole, number> = {
  optimist: -90,
  critic: -18,
  scientist: 54,
  economist: 126,
  strategist: 198,
};

interface StepView {
  title: string;
  note: string;
  state: 'done' | 'active' | 'pending';
}

function transcriptSummary(response: DebateResponse): string {
  const total = response.debate.length;
  if (total === 0) return 'Backend returned no debate transcript.';
  const rounds = roundsOf(response.debate).length;
  const challenges = response.debate.filter((m) => m.kind === 'challenge').length;
  const rebuttals = response.debate.filter((m) => m.kind === 'rebuttal').length;
  const parts = [`${total} turn${total === 1 ? '' : 's'}`, `${rounds} round${rounds === 1 ? '' : 's'}`];
  if (challenges > 0) parts.push(`${challenges} challenge${challenges === 1 ? '' : 's'}`);
  if (rebuttals > 0) parts.push(`${rebuttals} rebuttal${rebuttals === 1 ? '' : 's'}`);
  return `${parts.join(' · ')} received from the API.`;
}

function buildSteps(
  phase: SessionPhase,
  source: ResponseSource,
  demoStep: number,
  response: DebateResponse | null,
): StepView[] {
  const demo = source === 'demo';
  const simulated = (text: string) => (demo ? `${text} (simulated)` : text);

  if (phase === 'assembling' && demo) {
    // Purely client-side, scripted progression — explicitly labelled simulated.
    const notes = [
      'Loading the scripted council roster.',
      'Simulated agents are reading the sample brief.',
      'Simulated independent opinions are being prepared.',
      'Simulated debate rounds are being played back.',
      'Simulated verdict synthesis is queued.',
    ];
    const titles = [
      'Initialising Council',
      'Agents Analysing Decision',
      'Independent Opinions Prepared',
      'Council Debate Completed',
      'Preparing Final Verdict',
    ];
    return titles.map((title, index) => ({
      title,
      note: notes[index],
      state: index < demoStep ? 'done' : index === demoStep ? 'active' : 'pending',
    }));
  }

  if (phase === 'assembling') {
    // Live: nothing is claimed until the backend has actually responded.
    return [
      {
        title: 'Initialising Council',
        note: 'Brief validated. POST /api/debate dispatched to the backend.',
        state: 'done',
      },
      {
        title: 'Agents Analysing Decision',
        note: 'Awaiting the backend response. The request is non-streaming, so agent progress is not reported live.',
        state: 'active',
      },
      {
        title: 'Independent Opinions Prepared',
        note: 'Will be confirmed when the response arrives.',
        state: 'pending',
      },
      {
        title: 'Council Debate Completed',
        note: 'Will be confirmed when the response arrives.',
        state: 'pending',
      },
      {
        title: 'Preparing Final Verdict',
        note: 'Queued until the transcript and verdict are received.',
        state: 'pending',
      },
    ];
  }

  // phase === 'preparing' — the response has arrived and can be trusted.
  const agents = response?.agents ?? [];
  const debate = response?.debate ?? [];
  const roles = new Set(agents.map((agent) => agent.role));
  const rounds = roundsOf(debate);
  const hasDebate = debate.length > 0;
  const challengeRounds = rounds.filter((round) => kindsInRound(debate, round).includes('challenge'));
  const hasChallenges = challengeRounds.length > 0;

  return [
    {
      title: 'Initialising Council',
      note: simulated('Roster initialised.'),
      state: 'done',
    },
    {
      title: 'Agents Analysing Decision',
      note: simulated(
        `${agents.length} agent${agents.length === 1 ? '' : 's'} returned an independent analysis.`,
      ),
      state: 'done',
    },
    {
      title: 'Independent Opinions Prepared',
      note: simulated(
        agents.length > 0
          ? `${roles.size} distinct role${roles.size === 1 ? '' : 's'} across ${agents.length} opinion${agents.length === 1 ? '' : 's'} received.`
          : 'No agent opinions were returned.',
      ),
      state: 'done',
    },
    {
      title: 'Council Debate Completed',
      note: simulated(
        hasDebate
          ? transcriptSummary(response as DebateResponse)
          : 'Response contained no debate turns.',
      ),
      state: 'done',
    },
    {
      title: 'Preparing Final Verdict',
      note: simulated(
        hasChallenges
          ? 'Verdict received. Replay of openings, challenges and rebuttals starts next.'
          : 'Verdict received. Replay of the returned turns starts next.',
      ),
      state: 'active',
    },
  ];
}

export interface AssemblyStageProps {
  phase: SessionPhase;
  source: ResponseSource;
  demoStep: number;
  elapsedSeconds: number;
  response: DebateResponse | null;
  onCancel: () => void;
}

export function AssemblyStage({
  phase,
  source,
  demoStep,
  elapsedSeconds,
  response,
  onCancel,
}: AssemblyStageProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const demo = source === 'demo';
  const steps = buildSteps(phase, source, demoStep, response);
  const activeIndex = Math.max(0, steps.findIndex((step) => step.state === 'active'));
  const activeStep = steps[activeIndex];
  const completed = steps.filter((step) => step.state === 'done').length;
  const progress = Math.round((completed / steps.length) * 100);
  const radius = 38;

  const stageLabel = phase === 'assembling' ? 'ASSEMBLING THE COUNCIL' : 'PREPARING FINAL VERDICT';

  return (
    <section
      className="glass-deep relative flex h-full min-h-[560px] flex-col overflow-hidden rounded-3xl"
      aria-labelledby={`${uid}-stage-title`}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_0%,rgba(109,124,255,0.22),transparent_70%)]" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-ion-300/70 to-transparent" aria-hidden="true" />

      <div className="relative flex flex-col items-center px-5 pb-5 pt-6 text-center sm:pt-7">
        <span className={cx('badge', demo ? 'badge-demo' : 'badge-info')}>
          {demo ? (
            <>
              <FlaskConical className="h-3 w-3" aria-hidden="true" />
              Demo · Simulated assembly
            </>
          ) : (
            <>
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              Live request · non-streaming
            </>
          )}
        </span>

        <h2
          id={`${uid}-stage-title`}
          className="mt-4 font-display text-[22px] font-semibold uppercase tracking-[0.16em] text-white sm:text-2xl"
        >
          {stageLabel}
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400" role="status" aria-live="polite">
          {activeStep ? activeStep.note : 'Working…'}
        </p>
      </div>

      <div className="relative flex flex-1 items-center justify-center px-4">
        {/* Orbiting seats around the council core */}
        <div className="assembly-visual" aria-hidden="true">
          <div className="absolute inset-[6%] rounded-full border border-white/[0.06]" />
          <div className="assembly-ring-outer" />
          <div className="assembly-ring-inner" />

          {/* connection spokes from core to each seat */}
          <svg viewBox="0 0 250 250" className="absolute inset-0 h-full w-full">
            {ROLE_ORDER.map((role, index) => {
              const meta = AGENT_META[role];
              const radians = (SEAT_ANGLES[role] * Math.PI) / 180;
              const x = 125 + radius * 2.5 * Math.cos(radians);
              const y = 125 + radius * 2.5 * Math.sin(radians);
              const seatDone = demo ? index < demoStep : phase === 'preparing' || index < 2;
              return (
                <line
                  key={role}
                  x1={125}
                  y1={125}
                  x2={x}
                  y2={y}
                  stroke={meta.accent}
                  strokeOpacity={seatDone ? 0.55 : 0.16}
                  strokeWidth={seatDone ? 1.4 : 1}
                  strokeDasharray={seatDone ? 'none' : '3 6'}
                />
              );
            })}
          </svg>

          <div className="assembly-core-orb">
            <LogoMark size={40} />
          </div>

          {ROLE_ORDER.map((role, index) => {
            const meta = AGENT_META[role];
            const radians = (SEAT_ANGLES[role] * Math.PI) / 180;
            const left = 50 + radius * Math.cos(radians);
            const top = 50 + radius * Math.sin(radians);
            const active = demo ? index === demoStep : phase === 'preparing' ? true : index < 2;
            const lit = demo ? index <= demoStep : phase === 'preparing' || index < 2;
            return (
              <div
                key={role}
                className="assembly-seat"
                style={{
                  left: `${left}%`,
                  top: `${top}%`,
                  ...accentVars(meta),
                }}
              >
                <div className="relative flex flex-col items-center gap-1.5">
                  <motion.div
                    animate={{
                      scale: lit ? 1 : 0.86,
                      opacity: lit ? 1 : 0.4,
                    }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <AgentAvatar
                      role={role}
                      size={48}
                      speaking={active}
                      className={cx(!lit && 'grayscale-[35%]')}
                    />
                  </motion.div>
                  <span
                    className={cx(
                      'rounded-full border border-white/10 bg-night-950/85 px-2 py-0.5 font-mono text-[8px] font-medium uppercase tracking-[0.14em] transition-colors duration-300',
                    )}
                    style={{ color: lit ? meta.accent : '#64748b' }}
                  >
                    {meta.shortName}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Stage checklist */}
      <div className="relative mx-4 mb-4 rounded-2xl border border-white/[0.08] bg-black/30 p-3.5 sm:mx-5 sm:mb-5 sm:p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow text-slate-400">
            {demo ? 'Simulated stages' : 'Request stages'}
          </p>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tabular-nums text-slate-400">
            <Loader2 className="h-3 w-3 animate-spin text-ion-300" aria-hidden="true" />
            {formatClock(elapsedSeconds)} elapsed
          </span>
        </div>

        <div
          className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/[0.08]"
          role="progressbar"
          aria-label={demo ? 'Simulated assembly progress' : 'Assembly stage progress'}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <motion.span
            className={cx(
              'block h-full rounded-full',
              demo
                ? 'bg-gradient-to-r from-amber-400 to-amber-200'
                : 'bg-gradient-to-r from-ion-500 via-ion-300 to-cyan-300',
            )}
            initial={false}
            animate={{ width: `${Math.max(8, progress)}%` }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>

        <ol className="mt-3.5 space-y-0.5" aria-label="Assembly stages">
          {steps.map((step, index) => {
            const isDone = step.state === 'done';
            const isActive = step.state === 'active';
            return (
              <li
                key={step.title}
                className={cx(
                  'flex items-start gap-3 rounded-xl px-2 py-2 transition-colors duration-300',
                  isActive && 'bg-white/[0.045]',
                )}
                aria-current={isActive ? 'step' : undefined}
              >
                <span
                  className={cx(
                    'mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full border text-[10px]',
                    isDone
                      ? 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300'
                      : isActive
                        ? demo
                          ? 'border-amber-300/50 bg-amber-300/10 text-amber-200'
                          : 'border-ion-300/50 bg-ion-500/15 text-ion-200'
                        : 'border-white/10 bg-white/[0.03] text-slate-600',
                  )}
                >
                  {isDone ? (
                    <Check className="h-3 w-3" strokeWidth={2.6} aria-hidden="true" />
                  ) : isActive ? (
                    <span
                      className={cx('step-spinner h-3 w-3 border-2')}
                      style={{ '--step-color': demo ? '#fcd34d' : '#a5b0ff' } as CSSProperties}
                      aria-hidden="true"
                    />
                  ) : (
                    <span className="font-mono text-[9px]">{index + 1}</span>
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={cx(
                      'text-[13px] font-semibold leading-tight',
                      isDone ? 'text-slate-300' : isActive ? 'text-white' : 'text-slate-500',
                    )}
                  >
                    {step.title}
                    <span className="sr-only">
                      {isDone ? ' — complete' : isActive ? ' — in progress' : ' — waiting'}
                    </span>
                  </p>
                  <p
                    className={cx(
                      'mt-1 text-[11.5px] leading-relaxed',
                      isDone ? 'text-slate-400' : isActive ? 'text-slate-300' : 'text-slate-600',
                    )}
                  >
                    {step.note}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="mt-3 flex flex-col gap-2.5 border-t border-white/[0.07] pt-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] leading-relaxed text-slate-500">
            {demo
              ? 'Scripted client-side timeline. No network request is made in Demo Mode.'
              : 'The backend computes every agent and round before replying once. No turn is invented while you wait.'}
          </p>
          <button type="button" className="btn btn-danger btn-sm flex-none self-start sm:self-auto" onClick={onCancel}>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            {demo ? 'Stop Demo' : 'Cancel Request'}
          </button>
        </div>
      </div>
    </section>
  );
}
