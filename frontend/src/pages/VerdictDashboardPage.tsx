import { useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  CheckSquare,
  Copy,
  Download,
  FlaskConical,
  MessageSquareText,
  Plus,
  Scale,
  Sparkles,
} from 'lucide-react';
import { AGENTS_META } from '../config/agents';
import type { CouncilSession } from '../types/council';
import {
  buildSummaryMarkdown,
  downloadSessionJson,
  getStanceStats,
} from '../utils/format';
import { AgentAvatar } from '../components/common/AgentAvatar';
import { ConfidenceRing } from '../components/common/ConfidenceRing';
import { ConfidenceComparisonChart } from '../components/charts/ConfidenceComparisonChart';
import { ConsensusBar } from '../components/charts/ConsensusBar';
import { CouncilRadarChart } from '../components/charts/CouncilRadarChart';

interface VerdictDashboardPageProps {
  session: CouncilSession;
  onReturnToDebate: () => void;
  onNewSession: () => void;
}

function severityBadge(severity?: 'low' | 'medium' | 'high') {
  if (!severity) return null;
  const cls =
    severity === 'high'
      ? 'border-rose-500/35 bg-rose-500/15 text-rose-300'
      : severity === 'medium'
        ? 'border-amber-500/35 bg-amber-500/15 text-amber-300'
        : 'border-slate-600/60 bg-slate-700/40 text-slate-300';
  return (
    <span className={`rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase ${cls}`}>
      {severity}
    </span>
  );
}

export function VerdictDashboardPage({
  session,
  onReturnToDebate,
  onNewSession,
}: VerdictDashboardPageProps) {
  const [copied, setCopied] = useState(false);

  const { verdict, agents, session_id } = session.response;
  const { counts } = getStanceStats(agents);

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildSummaryMarkdown(session));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const labelTone = verdict.decision_label.toLowerCase();
  const verdictAccent =
    labelTone.includes('not') || labelTone.includes('reject') || labelTone.includes('avoid')
      ? '#f43f5e'
      : labelTone.includes('conditional') ||
          labelTone.includes('verify') ||
          labelTone.includes('negotiate') ||
          labelTone.includes('hold')
        ? '#f59e0b'
        : '#10b981';

  return (
    <div className="mx-auto max-w-7xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero Verdict Banner */}
      <section className="glass-panel relative overflow-hidden rounded-3xl p-6 sm:p-9 animate-fade-in-up">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-20 blur-3xl"
          style={{ backgroundColor: verdictAccent }}
          aria-hidden="true"
        />

        <div className="relative grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-9">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-semibold uppercase tracking-wider"
                style={{
                  borderColor: `${verdictAccent}66`,
                  backgroundColor: `${verdictAccent}1f`,
                  color: verdictAccent,
                }}
              >
                <Award className="h-3.5 w-3.5" />
                {verdict.decision_label}
              </span>

              {session.source === 'demo' && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                  <FlaskConical className="h-3 w-3" />
                  Simulated Demo Verdict
                </span>
              )}

              <span className="font-mono text-[11px] text-slate-500">{session_id}</span>
            </div>

            <p className="text-xs font-medium text-slate-400">
              Question: <span className="text-slate-200">{session.request.decision}</span>
            </p>

            <h1 className="font-display text-2xl font-bold leading-snug text-white sm:text-3xl lg:text-[2rem]">
              {verdict.recommendation}
            </h1>

            <p className="max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {verdict.summary}
            </p>

            {verdict.rationale && (
              <p className="rounded-xl border border-slate-800/80 bg-obsidian-950/60 px-4 py-3 text-xs leading-relaxed text-slate-400">
                <strong className="text-slate-200">Synthesis rationale:</strong> {verdict.rationale}
              </p>
            )}
          </div>

          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-800/80 bg-obsidian-950/65 p-6 text-center lg:col-span-3">
            <ConfidenceRing
              value={verdict.overall_confidence}
              size={126}
              strokeWidth={10}
              color={verdictAccent}
              label="Confidence"
            />
            <p className="mt-3 text-xs font-medium text-slate-300">Overall Council Conviction</p>
            <p className="mt-0.5 font-mono text-[10px] text-slate-500">
              {counts.Support} Support · {counts.Neutral} Neutral · {counts.Oppose} Oppose
            </p>
          </div>
        </div>

        {/* Action Row */}
        <div className="relative mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopySummary}
              className="btn-secondary !py-2 !text-xs"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-300" />
                  Copied Brief
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Summary
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => downloadSessionJson(session)}
              className="btn-secondary !py-2 !text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onReturnToDebate}
              className="btn-secondary !py-2 !text-xs"
            >
              <MessageSquareText className="h-3.5 w-3.5" />
              Revisit Debate
            </button>
            <button type="button" onClick={onNewSession} className="btn-primary !py-2 !text-xs">
              <Plus className="h-3.5 w-3.5" />
              New Council Session
            </button>
          </div>
        </div>
      </section>

      {/* Visual Analytics Row */}
      <section className="grid gap-5 lg:grid-cols-3">
        <div className="glass-panel rounded-3xl p-6">
          <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-200">
            Position Breakdown
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Final distribution across all {agents.length} council seats.
          </p>
          <div className="mt-6">
            <ConsensusBar
              support={counts.Support}
              neutral={counts.Neutral}
              oppose={counts.Oppose}
            />
          </div>
          <div className="mt-6 grid grid-cols-5 gap-2 border-t border-slate-800/80 pt-5">
            {agents.map((agent) => (
              <div key={agent.id} className="flex flex-col items-center gap-1.5 text-center">
                <AgentAvatar agentId={agent.id} size="xs" />
                <span className="text-[9px] text-slate-400 truncate max-w-full">
                  {AGENTS_META[agent.id].shortName}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-6">
          <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-200">
            Agent Confidence Comparison
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Individual conviction level behind each perspective.
          </p>
          <div className="mt-5">
            <ConfidenceComparisonChart agents={agents} />
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-6">
          <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-200">
            Perspective Balance Radar
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Shape of conviction across all five decision lenses.
          </p>
          <div className="mt-2">
            <CouncilRadarChart agents={agents} />
          </div>
        </div>
      </section>

      {/* Risks vs Opportunities Matrix */}
      <section className="grid gap-5 lg:grid-cols-2">
        <div className="glass-panel rounded-3xl border-rose-500/20 p-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/15 text-rose-300">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white">Key Risks</h2>
              <p className="text-xs text-slate-400">Failure modes surfaced during deliberation</p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {verdict.risks.length > 0 ? (
              verdict.risks.map((risk, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-rose-500/20 bg-rose-500/[0.06] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-rose-100">{risk.title}</h3>
                    <div className="flex items-center gap-1.5">
                      {risk.owner_agent && (
                        <span className="font-mono text-[10px] text-slate-400">
                          via {AGENTS_META[risk.owner_agent].shortName}
                        </span>
                      )}
                      {severityBadge(risk.severity)}
                    </div>
                  </div>
                  {risk.description && (
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      {risk.description}
                    </p>
                  )}
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500">No explicit risks returned.</p>
            )}
          </div>
        </div>

        <div className="glass-panel rounded-3xl border-emerald-500/20 p-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-300">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white">Opportunities</h2>
              <p className="text-xs text-slate-400">Upside levers highlighted by the council</p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {verdict.opportunities.length > 0 ? (
              verdict.opportunities.map((opp, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.06] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-emerald-100">{opp.title}</h3>
                    <div className="flex items-center gap-1.5">
                      {opp.owner_agent && (
                        <span className="font-mono text-[10px] text-slate-400">
                          via {AGENTS_META[opp.owner_agent].shortName}
                        </span>
                      )}
                      {opp.severity && (
                        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[9px] uppercase text-emerald-300">
                          {opp.severity} impact
                        </span>
                      )}
                    </div>
                  </div>
                  {opp.description && (
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      {opp.description}
                    </p>
                  )}
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500">No explicit opportunities returned.</p>
            )}
          </div>
        </div>
      </section>

      {/* Recommended Next Steps & Important Disagreements */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="glass-panel rounded-3xl p-6 lg:col-span-7">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/15 text-cyan-300">
              <CheckSquare className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white">Recommended Next Steps</h2>
              <p className="text-xs text-slate-400">Sequenced actions to execute safely</p>
            </div>
          </div>

          <ol className="mt-5 space-y-3">
            {verdict.next_steps.length > 0 ? (
              verdict.next_steps.map((step) => (
                <li
                  key={step.step}
                  className="flex gap-4 rounded-2xl border border-slate-800/80 bg-obsidian-950/60 p-4"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-cyan-500/35 bg-cyan-500/15 font-mono text-xs font-bold text-cyan-200">
                    {String(step.step).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-white">{step.title}</h3>
                      <div className="flex items-center gap-1.5">
                        {step.timeframe && (
                          <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                            {step.timeframe}
                          </span>
                        )}
                        {step.priority && (
                          <span
                            className={`rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase ${
                              step.priority === 'high'
                                ? 'border-cyan-500/35 bg-cyan-500/15 text-cyan-200'
                                : 'border-slate-700 bg-slate-800/70 text-slate-400'
                            }`}
                          >
                            {step.priority}
                          </span>
                        )}
                      </div>
                    </div>
                    {step.detail && (
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{step.detail}</p>
                    )}
                  </div>
                </li>
              ))
            ) : (
              <p className="text-xs text-slate-500">No next steps returned.</p>
            )}
          </ol>
        </div>

        <div className="glass-panel rounded-3xl p-6 lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-500/15 text-violet-300">
              <Scale className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white">Important Disagreements</h2>
              <p className="text-xs text-slate-400">Where council lenses genuinely diverged</p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {verdict.disagreements.length > 0 ? (
              verdict.disagreements.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-violet-500/20 bg-violet-500/[0.06] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex -space-x-1.5">
                      {item.agents.map((aid) => (
                        <AgentAvatar key={aid} agentId={aid} size="xs" />
                      ))}
                    </div>
                    <span className="font-mono text-[10px] text-violet-200/80">
                      {item.agents.map((a) => AGENTS_META[a].shortName).join(' vs ')}
                    </span>
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-white">{item.topic}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{item.summary}</p>
                  {item.resolution_note && (
                    <p className="mt-2.5 border-t border-slate-800/70 pt-2 text-[11px] text-cyan-200/90">
                      <strong className="font-medium text-cyan-300">How weighed:</strong>{' '}
                      {item.resolution_note}
                    </p>
                  )}
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500">
                No major unresolved disagreements reported.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
