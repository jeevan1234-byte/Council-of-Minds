import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Fingerprint,
  FlaskConical,
  Footprints,
  Gauge,
  KeyRound,
  ListChecks,
  MessageSquareQuote,
  Radio,
  RotateCcw,
  Scale,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import { AGENT_META, STANCE_META } from '../../config/agents';
import { usePrefersReducedMotion } from '../../hooks/useElapsed';
import {
  confidenceBand,
  cx,
  formatDateTime,
  roundsOf,
  sortAgents,
  toPercent,
} from '../../lib/council';
import type {
  DebateResponse,
  DebateResultMeta,
  ResponseSource,
  Stance,
} from '../../types/council';
import { AgentAvatar } from '../ui/AgentAvatar';
import { ConfidenceRing } from '../ui/ConfidenceBar';

const STANCE_ORDER: Stance[] = ['support', 'oppose', 'mixed', 'neutral'];

export interface VerdictDashboardProps {
  response: DebateResponse;
  source: ResponseSource;
  meta: DebateResultMeta | null;
  onNewSession: () => void;
}

export function VerdictDashboard({
  response,
  source,
  meta,
  onNewSession,
}: VerdictDashboardProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const demo = source === 'demo';
  const { verdict } = response;
  const agents = sortAgents(response.agents);
  const turns = response.debate.length;
  const rounds = roundsOf(response.debate).length;
  const percent = toPercent(verdict.confidence);

  const counts: Record<Stance, number> = { support: 0, oppose: 0, mixed: 0, neutral: 0 };
  for (const agent of agents) counts[agent.stance] += 1;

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
    <motion.section
      ref={sectionRef}
      id="verdict"
      initial={{ opacity: 0, y: 26 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      aria-labelledby="verdict-heading"
      className="room-span glass-deep relative scroll-mt-20 overflow-hidden rounded-[28px]"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_42%_at_50%_0%,rgba(109,124,255,0.22),transparent_72%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-cyan-400/[0.07] blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-violet-500/[0.09] blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-ion-300/80 to-transparent"
        aria-hidden="true"
      />

      <div className="relative px-5 pb-5 pt-6 sm:px-7 sm:pb-7 sm:pt-8">
        {/* Header */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <p className="eyebrow flex items-center gap-2">
              <Scale className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              Final Verdict
            </p>
            <h2
              id="verdict-heading"
              className="mt-2 font-display text-2xl font-semibold tracking-[-0.03em] text-white sm:text-[32px] sm:leading-[1.1]"
            >
              The council has decided.
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 lg:justify-end">
            {demo ? (
              <span className="badge badge-demo">
                <FlaskConical className="h-3 w-3" aria-hidden="true" />
                Demo · Simulated verdict
              </span>
            ) : (
              <span className="badge badge-live">
                <Radio className="h-3 w-3" aria-hidden="true" />
                Live backend verdict
              </span>
            )}
            <span className="badge badge-info">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              Status: {response.status}
            </span>
          </div>
        </div>

        {/* Recommendation + confidence */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-10">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 flex-none text-ion-300" aria-hidden="true" />
              <p className="eyebrow text-ion-200/85">Recommendation</p>
            </div>
            <p className="mt-3 font-display text-[22px] font-medium leading-[1.32] tracking-[-0.015em] text-white sm:text-[28px] sm:leading-[1.3]">
              {verdict.recommendation}
            </p>
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-[15px]">
              {verdict.summary}
            </p>
          </div>

          <div className="flex items-center gap-4 rounded-3xl border border-white/[0.08] bg-black/25 p-4 lg:w-[228px] lg:flex-col lg:gap-2.5 lg:p-5 lg:text-center">
            <ConfidenceRing confidence={verdict.confidence} size={128} label="Confidence" />
            <div className="min-w-0">
              <p className="font-display text-base font-semibold tracking-[-0.01em] text-white">
                {confidenceBand(verdict.confidence)}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                How sure the synthesis is, given the evidence and dissent ({percent}% on the
                contract’s 0–1 scale).
              </p>
            </div>
          </div>
        </div>

        {/* Stance distribution — derived from the returned agents */}
        <div className="mt-7 rounded-3xl border border-white/[0.07] bg-black/20 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-ion-300" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-slate-100">Where the council landed</h3>
            </div>
            <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-slate-500">
              Derived from {agents.length} agent stance{agents.length === 1 ? '' : 's'}
            </p>
          </div>

          <div
            className="mt-4 flex h-2.5 w-full gap-1 overflow-hidden rounded-full"
            role="img"
            aria-label={STANCE_ORDER.map((stance) => `${counts[stance]} ${STANCE_META[stance].label.toLowerCase()}`).join(', ')}
          >
            {STANCE_ORDER.map((stance) =>
              counts[stance] > 0 ? (
                <span
                  key={stance}
                  className="h-full rounded-full"
                  style={{
                    width: `${(counts[stance] / agents.length) * 100}%`,
                    background: `linear-gradient(90deg, rgb(${STANCE_META[stance].rgb} / 0.65), ${STANCE_META[stance].color})`,
                  }}
                />
              ) : null,
            )}
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start sm:gap-5">
            <ul className="flex flex-wrap gap-2" aria-label="Stance counts">
              {STANCE_ORDER.map((stance) => {
                const stanceMeta = STANCE_META[stance];
                return (
                  <li
                    key={stance}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-2.5 py-1.5"
                  >
                    <span
                      className="h-2 w-2 flex-none rounded-full"
                      style={{ backgroundColor: stanceMeta.color, boxShadow: `0 0 8px ${stanceMeta.color}` }}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-medium text-slate-200">{stanceMeta.label}</span>
                    <span className="font-mono text-xs font-semibold tabular-nums text-white">
                      {counts[stance]}
                    </span>
                  </li>
                );
              })}
            </ul>

            <ul className="flex flex-wrap gap-x-4 gap-y-2 sm:justify-end" aria-label="Individual agent positions">
              {agents.map((agent) => {
                const roleMeta = AGENT_META[agent.role];
                return (
                  <li key={`${agent.role}-${agent.name}`} className="inline-flex items-center gap-2">
                    <AgentAvatar role={agent.role} size={24} />
                    <span className="text-xs font-medium text-slate-200">{roleMeta.shortName}</span>
                    <span className="stance-chip" data-stance={agent.stance}>
                      {STANCE_META[agent.stance].label}
                    </span>
                    <span className="font-mono text-[10px] tabular-nums text-slate-400">
                      {toPercent(agent.confidence)}%
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Reasons / next steps / dissent / session record */}
        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)]">
          <div className="flex flex-col gap-4">
            {/* Key reasons */}
            <article className="rounded-3xl border border-white/[0.07] bg-white/[0.025] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ListChecks className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                  <h3 className="font-display text-base font-semibold tracking-[-0.01em] text-white">
                    Key reasons
                  </h3>
                </div>
                <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-slate-500">
                  {verdict.key_reasons.length} point{verdict.key_reasons.length === 1 ? '' : 's'}
                </span>
              </div>
              {verdict.key_reasons.length > 0 ? (
                <ol className="mt-4 space-y-2.5">
                  {verdict.key_reasons.map((reason, index) => (
                    <motion.li
                      key={`${index}-${reason}`}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.35, delay: 0.08 + index * 0.06, ease: [0.22, 1, 0.36, 1] }}
                      className="flex gap-3 rounded-2xl border border-white/[0.06] bg-black/20 p-3 sm:gap-3.5 sm:p-3.5"
                    >
                      <span className="grid h-6 w-6 flex-none place-items-center rounded-lg border border-emerald-400/25 bg-emerald-400/10 font-mono text-[10px] font-semibold text-emerald-200">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <p className="text-[13.5px] leading-relaxed text-slate-200">{reason}</p>
                    </motion.li>
                  ))}
                </ol>
              ) : (
                <p className="mt-3 text-[13px] leading-relaxed text-slate-400">
                  The API returned no key reasons for this verdict.
                </p>
              )}
            </article>

            {/* Next steps */}
            <article className="rounded-3xl border border-white/[0.07] bg-white/[0.025] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Footprints className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                  <h3 className="font-display text-base font-semibold tracking-[-0.01em] text-white">
                    Next steps
                  </h3>
                </div>
                <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-slate-500">
                  {verdict.next_steps.length} action{verdict.next_steps.length === 1 ? '' : 's'}
                </span>
              </div>
              {verdict.next_steps.length > 0 ? (
                <ol className="mt-4 space-y-3">
                  {verdict.next_steps.map((step, index) => (
                    <motion.li
                      key={`${index}-${step}`}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.35, delay: 0.16 + index * 0.06, ease: [0.22, 1, 0.36, 1] }}
                      className="relative flex gap-3 pl-0.5"
                    >
                      <span className="relative z-10 grid h-6 w-6 flex-none place-items-center rounded-full border border-cyan-300/30 bg-[#0a1120] font-mono text-[10px] font-semibold text-cyan-200">
                        {index + 1}
                      </span>
                      {index < verdict.next_steps.length - 1 && (
                        <span
                          className="absolute left-[11.5px] top-6 h-[calc(100%-0.2rem)] w-px bg-gradient-to-b from-cyan-300/30 to-white/[0.06]"
                          aria-hidden="true"
                        />
                      )}
                      <p className="flex-1 pb-0.5 text-[13.5px] leading-relaxed text-slate-200">
                        {step}
                      </p>
                    </motion.li>
                  ))}
                </ol>
              ) : (
                <p className="mt-3 text-[13px] leading-relaxed text-slate-400">
                  The API returned no next steps for this verdict.
                </p>
              )}
            </article>
          </div>

          <div className="flex flex-col gap-4">
            {/* Dissent */}
            <article
              className={cx(
                'rounded-3xl border p-4 sm:p-5',
                verdict.dissent
                  ? 'border-rose-400/25 bg-rose-500/[0.07]'
                  : 'border-emerald-400/20 bg-emerald-400/[0.055]',
              )}
            >
              <div className="flex items-center gap-2">
                {verdict.dissent ? (
                  <MessageSquareQuote className="h-4 w-4 text-rose-300" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                )}
                <h3 className="font-display text-base font-semibold tracking-[-0.01em] text-white">
                  {verdict.dissent ? 'Dissenting view' : 'No dissent recorded'}
                </h3>
              </div>
              {verdict.dissent ? (
                <>
                  <blockquote className="mt-3 border-l-2 border-rose-300/50 pl-3.5 text-[13.5px] leading-relaxed text-rose-50/90">
                    {verdict.dissent}
                  </blockquote>
                  <p className="mt-3 font-mono text-[9.5px] uppercase tracking-[0.13em] text-rose-200/60">
                    Strongest minority position · verdict still stands
                  </p>
                </>
              ) : (
                <p className="mt-3 text-[13.5px] leading-relaxed text-emerald-50/85">
                  The API returned no dissenting view for this decision. The synthesis was not
                  contested by a formal minority statement.
                </p>
              )}
            </article>

            {/* Session record */}
            <article className="flex-1 rounded-3xl border border-white/[0.07] bg-white/[0.025] p-4 sm:p-5">
              <div className="flex items-center gap-2">
                <Fingerprint className="h-4 w-4 text-ion-300" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold tracking-[-0.01em] text-white">
                  Session record
                </h3>
              </div>
              <dl className="mt-3.5 space-y-2.5 text-[12.5px]">
                <div className="flex items-start justify-between gap-3 border-b border-white/[0.05] pb-2.5">
                  <dt className="flex flex-none items-center gap-1.5 text-slate-500">
                    <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                    Session ID
                  </dt>
                  <dd className="min-w-0 break-all text-right font-mono text-[11px] text-slate-200">
                    {response.session_id}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3 border-b border-white/[0.05] pb-2.5">
                  <dt className="flex flex-none items-center gap-1.5 text-slate-500">
                    <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                    Created
                  </dt>
                  <dd className="text-right text-slate-200">{formatDateTime(response.created_at)}</dd>
                </div>
                <div className="flex items-start justify-between gap-3 border-b border-white/[0.05] pb-2.5">
                  <dt className="flex flex-none items-center gap-1.5 text-slate-500">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    Deliberation
                  </dt>
                  <dd className="text-right text-slate-200">
                    {agents.length} agents · {turns} turn{turns === 1 ? '' : 's'}
                    {rounds > 0 ? ` · ${rounds} round${rounds === 1 ? '' : 's'}` : ''}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3 border-b border-white/[0.05] pb-2.5">
                  <dt className="flex flex-none items-center gap-1.5 text-slate-500">
                    <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
                    Source
                  </dt>
                  <dd className={cx('text-right font-medium', demo ? 'text-amber-300' : 'text-emerald-300')}>
                    {demo ? 'Demo Mode · scripted sample' : 'POST /api/debate · live'}
                  </dd>
                </div>
                {!demo && meta?.rateLimit && meta.rateLimit.remaining !== null && (
                  <div className="flex items-start justify-between gap-3 border-b border-white/[0.05] pb-2.5">
                    <dt className="flex flex-none items-center gap-1.5 text-slate-500">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      Rate limit left
                    </dt>
                    <dd className="text-right text-slate-200">
                      {meta.rateLimit.remaining}
                      {meta.rateLimit.limit !== null ? ` / ${meta.rateLimit.limit}` : ''} this minute
                    </dd>
                  </div>
                )}
                {!demo && meta?.requestId && (
                  <div className="flex items-start justify-between gap-3">
                    <dt className="flex flex-none items-center gap-1.5 text-slate-500">
                      <Fingerprint className="h-3.5 w-3.5" aria-hidden="true" />
                      Request ID
                    </dt>
                    <dd className="min-w-0 break-all text-right font-mono text-[11px] text-slate-300">
                      {meta.requestId}
                    </dd>
                  </div>
                )}
              </dl>
              <p className="mt-3.5 text-[11.5px] leading-relaxed text-slate-500">
                {demo
                  ? 'This record describes the simulated sample shown in Demo Mode — no API request was made.'
                  : 'Everything in this verdict comes directly from the backend response. Risks and alternatives appear only through the agents’ analyses, reasons and dissent.'}
              </p>
            </article>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-5 flex flex-col-reverse items-stretch justify-between gap-3 border-t border-white/[0.07] pt-4 sm:flex-row sm:items-center">
          <p className="text-[12px] leading-relaxed text-slate-500">
            {demo
              ? 'Simulated data · scripted in the browser for demonstration.'
              : 'Live data · computed by the backend and replayed above in order.'}{' '}
            Confidence is reported as a calibrated 0–1 score and shown here as a percentage.
          </p>
          <button type="button" className="btn btn-primary btn-sm flex-none self-start sm:self-auto" onClick={onNewSession}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            New Session
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </motion.section>
  );
}
