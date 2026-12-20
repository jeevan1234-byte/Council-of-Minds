import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  MessageSquareText,
  Sparkles,
} from 'lucide-react';
import { AGENTS_META } from '../config/agents';
import type { AgentId, AgentPosition, CouncilSession } from '../types/council';
import { formatElapsed, getStanceStats } from '../utils/format';
import { AgentAvatar } from '../components/common/AgentAvatar';
import { ConfidenceRing } from '../components/common/ConfidenceRing';
import { PositionBadge } from '../components/common/PositionBadge';
import { ConsensusBar } from '../components/charts/ConsensusBar';

interface CouncilDashboardPageProps {
  session: CouncilSession;
  onEnterDebate: (filterAgentId?: AgentId) => void;
  onViewVerdict: () => void;
}

type PositionFilter = 'All' | AgentPosition;

export function CouncilDashboardPage({
  session,
  onEnterDebate,
  onViewVerdict,
}: CouncilDashboardPageProps) {
  const [filter, setFilter] = useState<PositionFilter>('All');
  const [expandedReasoning, setExpandedReasoning] = useState<Record<string, boolean>>({});

  const { agents } = session.response;
  const { counts, averageConfidence } = getStanceStats(agents);

  const visibleAgents =
    filter === 'All' ? agents : agents.filter((agent) => agent.position === filter);

  const toggleReasoning = (id: string) => {
    setExpandedReasoning((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header & Summary Panel */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 animate-fade-in-up">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan-300">
                AI Council Assessment
              </span>
              {session.elapsedMs !== undefined && (
                <span className="rounded-full border border-slate-700/80 bg-obsidian-950/70 px-2.5 py-0.5 font-mono text-[10px] text-slate-400">
                  {session.source === 'demo' ? 'Sample dataset' : `Completed in ${formatElapsed(session.elapsedMs)}`}
                </span>
              )}
            </div>
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
              {session.request.decision}
            </h1>
            {session.request.context && (
              <p className="text-sm leading-relaxed text-slate-400">{session.request.context}</p>
            )}
            {session.request.constraints.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {session.request.constraints.map((c, idx) => (
                  <span
                    key={`${c}-${idx}`}
                    className="rounded-full border border-slate-700/70 bg-obsidian-950/70 px-2.5 py-1 text-[11px] text-slate-300"
                  >
                    {c}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <button type="button" onClick={() => onEnterDebate()} className="btn-primary">
              <MessageSquareText className="h-4 w-4" />
              Enter Debate Room
            </button>
            <button type="button" onClick={onViewVerdict} className="btn-secondary">
              Final Verdict
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Stance distribution strip */}
        <div className="mt-7 grid gap-6 border-t border-slate-800/80 pt-6 md:grid-cols-12 md:items-center">
          <div className="md:col-span-8">
            <p className="mb-2.5 font-mono text-[10px] uppercase tracking-widest text-slate-400">
              Council Alignment Distribution
            </p>
            <ConsensusBar
              support={counts.Support}
              neutral={counts.Neutral}
              oppose={counts.Oppose}
            />
          </div>
          <div className="flex items-center justify-start gap-6 md:col-span-4 md:justify-end">
            <div className="text-left md:text-right">
              <p className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
                Avg Conviction
              </p>
              <p className="font-display text-2xl font-bold text-white">{averageConfidence}%</p>
            </div>
            <div className="h-9 w-px bg-slate-800" />
            <div className="text-left md:text-right">
              <p className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
                Debate Turns
              </p>
              <p className="font-display text-2xl font-bold text-cyan-300">
                {session.response.debate.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['All', 'Support', 'Neutral', 'Oppose'] as PositionFilter[]).map((tab) => {
            const active = filter === tab;
            const count = tab === 'All' ? agents.length : counts[tab];
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-100'
                    : 'border-slate-800 bg-obsidian-900/70 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <span>{tab === 'All' ? 'All Minds' : tab}</span>
                <span className="rounded bg-slate-800/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <p className="font-mono text-[11px] text-slate-500">
          Showing {visibleAgents.length} of {agents.length} perspectives
        </p>
      </div>

      {/* Five Agent Cards */}
      {visibleAgents.length === 0 ? (
        <div className="glass-panel mt-6 rounded-2xl p-10 text-center text-sm text-slate-400">
          No council members hold the <strong className="text-slate-200">{filter}</strong> position
          for this decision.
        </div>
      ) : (
        <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visibleAgents.map((agent) => {
            const meta = AGENTS_META[agent.id];
            const isExpanded = expandedReasoning[agent.id] ?? true;

            return (
              <article
                key={agent.id}
                className="glass-panel glass-panel-hover relative flex h-full flex-col overflow-hidden rounded-3xl p-6"
              >
                {/* Top accent line */}
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-1"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${meta.color}, transparent)`,
                  }}
                />

                {/* Card Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <AgentAvatar agentId={agent.id} size="lg" />
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-lg font-bold text-white">
                        {agent.name}
                      </h2>
                      <p className={`truncate text-xs font-medium ${meta.text}`}>{agent.role}</p>
                    </div>
                  </div>
                  <ConfidenceRing
                    value={agent.confidence}
                    size={54}
                    strokeWidth={5}
                    color={meta.color}
                  />
                </div>

                {/* Position & Personality */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <PositionBadge position={agent.position} />
                  <span className="rounded-full border border-slate-700/70 bg-obsidian-950/70 px-2.5 py-1 text-[10px] font-medium text-slate-400">
                    {meta.lens}
                  </span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-400">{agent.personality}</p>

                {/* Main Argument */}
                <div
                  className="mt-4 rounded-2xl border p-4"
                  style={{
                    borderColor: `${meta.color}38`,
                    backgroundColor: `${meta.color}0d`,
                  }}
                >
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                    Main Argument
                  </p>
                  <p className="mt-1.5 text-sm font-medium leading-relaxed text-slate-100">
                    {agent.main_argument || 'No summary argument provided.'}
                  </p>
                </div>

                {/* Reasoning */}
                {agent.reasoning && (
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => toggleReasoning(agent.id)}
                      className="flex w-full items-center justify-between text-left font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-400 transition hover:text-slate-200"
                    >
                      <span>Reasoning Trace</span>
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                    {isExpanded && (
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">
                        {agent.reasoning}
                      </p>
                    )}
                  </div>
                )}

                {/* Risks & Opportunities */}
                <div className="mt-5 grid flex-1 gap-3 border-t border-slate-800/80 pt-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-rose-500/20 bg-rose-500/[0.06] p-3">
                    <p className="mb-1.5 inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-rose-300">
                      <AlertTriangle className="h-3 w-3" />
                      Risks
                    </p>
                    {agent.risks.length > 0 ? (
                      <ul className="space-y-1.5 text-[11px] leading-snug text-slate-300">
                        {agent.risks.map((risk, idx) => (
                          <li key={idx} className="flex gap-1.5">
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-rose-400" />
                            <span>{risk}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[11px] text-slate-500">None flagged.</p>
                    )}
                  </div>

                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-3">
                    <p className="mb-1.5 inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                      <Sparkles className="h-3 w-3" />
                      Opportunities
                    </p>
                    {agent.opportunities.length > 0 ? (
                      <ul className="space-y-1.5 text-[11px] leading-snug text-slate-300">
                        {agent.opportunities.map((opp, idx) => (
                          <li key={idx} className="flex gap-1.5">
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-400" />
                            <span>{opp}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[11px] text-slate-500">None listed.</p>
                    )}
                  </div>
                </div>

                {/* Jump to Debate */}
                <button
                  type="button"
                  onClick={() => onEnterDebate(agent.id)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-obsidian-950/75 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-200"
                >
                  <MessageSquareText className="h-3.5 w-3.5" />
                  Trace {meta.shortName} in Debate Room
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
