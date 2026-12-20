import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  CornerDownRight,
  FastForward,
  Pause,
  Play,
  RefreshCw,
  SkipBack,
  SkipForward,
  Sparkles,
  Swords,
  ThumbsUp,
} from 'lucide-react';
import { AGENT_ORDER, AGENTS_META } from '../config/agents';
import type { AgentId, CouncilSession, DebateTurn } from '../types/council';
import { getRelationMeta } from '../utils/format';
import { AgentAvatar } from '../components/common/AgentAvatar';

interface DebateRoomPageProps {
  session: CouncilSession;
  initialAgentFilter: AgentId | 'all';
  onViewVerdict: () => void;
}

export function DebateRoomPage({
  session,
  initialAgentFilter,
  onViewVerdict,
}: DebateRoomPageProps) {
  const turns = useMemo(
    () => [...session.response.debate].sort((a, b) => a.order - b.order),
    [session.response.debate],
  );

  const rounds = useMemo(() => {
    const map = new Map<number, string>();
    for (const t of turns) {
      if (!map.has(t.round)) {
        map.set(t.round, t.round_title);
      }
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [turns]);

  const [agentFilter, setAgentFilter] = useState<AgentId | 'all'>(initialAgentFilter);
  const [roundFilter, setRoundFilter] = useState<number | 'all'>('all');
  const [visibleCount, setVisibleCount] = useState<number>(turns.length);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<1 | 1.5 | 2>(1);
  const [highlightedTurnId, setHighlightedTurnId] = useState<string | null>(null);

  const turnRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    setAgentFilter(initialAgentFilter);
  }, [initialAgentFilter]);

  useEffect(() => {
    setVisibleCount(turns.length);
    setIsPlaying(false);
    setRoundFilter('all');
  }, [session.response.session_id, turns.length]);

  useEffect(() => {
    if (!isPlaying) return;
    if (visibleCount >= turns.length) {
      setIsPlaying(false);
      return;
    }

    const delayMs = Math.round(2200 / playbackSpeed);
    const timer = window.setTimeout(() => {
      setVisibleCount((prev) => {
        const next = Math.min(turns.length, prev + 1);
        const target = turns[next - 1];
        if (target && turnRefs.current[target.id]) {
          turnRefs.current[target.id]?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
          });
        }
        return next;
      });
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [isPlaying, visibleCount, playbackSpeed, turns]);

  const turnLookup = useMemo(() => new Map(turns.map((t) => [t.id, t])), [turns]);

  const activeTurn: DebateTurn | undefined =
    visibleCount > 0 ? turns[Math.min(visibleCount - 1, turns.length - 1)] : undefined;

  const filteredTurns = useMemo(() => {
    const revealed = turns.slice(0, visibleCount);
    return revealed.filter((t) => {
      if (agentFilter !== 'all' && t.agent_id !== agentFilter) return false;
      if (roundFilter !== 'all' && t.round !== roundFilter) return false;
      return true;
    });
  }, [turns, visibleCount, agentFilter, roundFilter]);

  // Group filtered turns by round
  const groupedByRound = useMemo(() => {
    const groups: Array<{ round: number; title: string; items: DebateTurn[] }> = [];
    for (const turn of filteredTurns) {
      let group = groups.find((g) => g.round === turn.round);
      if (!group) {
        group = { round: turn.round, title: turn.round_title, items: [] };
        groups.push(group);
      }
      group.items.push(turn);
    }
    return groups;
  }, [filteredTurns]);

  // Live debate dynamics stats
  const stats = useMemo(() => {
    let agreements = 0;
    let disagreements = 0;
    let shifts = 0;
    const exchanges: Array<{ from: AgentId; to: AgentId; relation: DebateTurn['relation'] }> = [];

    for (const t of turns.slice(0, visibleCount)) {
      if (t.relation === 'agree' || t.relation === 'build_on') agreements += 1;
      if (t.relation === 'disagree' || t.relation === 'challenge') disagreements += 1;
      if (t.shift_note) shifts += 1;
      if (t.target_agent_id && t.target_agent_id !== t.agent_id) {
        exchanges.push({ from: t.agent_id, to: t.target_agent_id, relation: t.relation });
      }
    }
    return { agreements, disagreements, shifts, exchanges };
  }, [turns, visibleCount]);

  const handlePlayToggle = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (visibleCount >= turns.length) {
      setAgentFilter('all');
      setRoundFilter('all');
      setVisibleCount(1);
    }
    setIsPlaying(true);
  };

  const handleJumpToTurn = (turnId: string) => {
    setAgentFilter('all');
    setRoundFilter('all');
    const idx = turns.findIndex((t) => t.id === turnId);
    if (idx !== -1 && idx + 1 > visibleCount) {
      setVisibleCount(idx + 1);
    }
    setHighlightedTurnId(turnId);
    window.setTimeout(() => {
      turnRefs.current[turnId]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
    window.setTimeout(() => setHighlightedTurnId(null), 1500);
  };

  if (turns.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
        <div className="glass-panel rounded-3xl p-10">
          <h1 className="font-display text-2xl font-bold text-white">Debate Room Empty</h1>
          <p className="mt-2 text-sm text-slate-400">
            The backend returned no multi-round debate transcript inside{' '}
            <code className="font-mono text-cyan-300">response.debate</code>.
          </p>
          <button type="button" onClick={onViewVerdict} className="btn-primary mt-6">
            Proceed to Final Verdict
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header + Playback Bar */}
      <div className="glass-panel rounded-3xl p-5 sm:p-7 animate-fade-in-up">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-violet-300">
              Interactive Debate Room
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
              Live Cross-Examination Timeline
            </h1>
            <p className="mt-1.5 text-xs text-slate-400 sm:text-sm">
              Watch how each mind defends, challenges, and refines arguments across {rounds.length}{' '}
              round{rounds.length === 1 ? '' : 's'} ({visibleCount}/{turns.length} turns shown).
            </p>
          </div>

          {/* Playback Controls */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-800 bg-obsidian-950/75 p-2">
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setVisibleCount((prev) => Math.max(1, prev - 1));
              }}
              disabled={visibleCount <= 1}
              className="rounded-xl p-2 text-slate-300 transition hover:bg-slate-800 hover:text-white disabled:opacity-35"
              title="Previous turn"
              aria-label="Previous turn"
            >
              <SkipBack className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handlePlayToggle}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-400 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:brightness-110"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  {visibleCount >= turns.length ? 'Replay Debate' : 'Play'}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setVisibleCount((prev) => Math.min(turns.length, prev + 1));
              }}
              disabled={visibleCount >= turns.length}
              className="rounded-xl p-2 text-slate-300 transition hover:bg-slate-800 hover:text-white disabled:opacity-35"
              title="Next turn"
              aria-label="Next turn"
            >
              <SkipForward className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() =>
                setPlaybackSpeed((prev) => (prev === 1 ? 1.5 : prev === 1.5 ? 2 : 1))
              }
              className="rounded-xl border border-slate-700/80 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 transition hover:border-cyan-500/40"
              title="Playback speed"
            >
              {playbackSpeed}x
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setVisibleCount(turns.length);
              }}
              disabled={visibleCount >= turns.length}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700/80 px-2.5 py-1.5 text-[11px] text-slate-300 transition hover:border-slate-500 hover:text-white disabled:opacity-35"
            >
              <FastForward className="h-3 w-3" />
              Show All
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-violet-400 transition-all duration-500"
            style={{ width: `${(visibleCount / turns.length) * 100}%` }}
          />
        </div>

        {/* Filter Rows */}
        <div className="mt-5 flex flex-col gap-3 border-t border-slate-800/80 pt-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Round indicators */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRoundFilter('all')}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                roundFilter === 'all'
                  ? 'border-violet-400/50 bg-violet-500/15 text-violet-200'
                  : 'border-slate-800 bg-obsidian-950/60 text-slate-400 hover:text-slate-200'
              }`}
            >
              All Rounds
            </button>
            {rounds.map(([roundNum, title]) => (
              <button
                key={roundNum}
                type="button"
                onClick={() => setRoundFilter(roundNum)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                  roundFilter === roundNum
                    ? 'border-violet-400/50 bg-violet-500/15 text-violet-200'
                    : 'border-slate-800 bg-obsidian-950/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="font-mono">R{roundNum}</span>
                <span className="hidden md:inline"> · {title}</span>
              </button>
            ))}
          </div>

          {/* Agent Filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAgentFilter('all')}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                agentFilter === 'all'
                  ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-800 bg-obsidian-950/60 text-slate-400 hover:text-slate-200'
              }`}
            >
              All Voices
            </button>
            {AGENT_ORDER.map((id) => {
              const meta = AGENTS_META[id];
              const active = agentFilter === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setAgentFilter(active ? 'all' : id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                    active
                      ? `${meta.border} ${meta.softBg} ${meta.text}`
                      : 'border-slate-800 bg-obsidian-950/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
                  {meta.shortName}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="mt-7 grid gap-8 lg:grid-cols-12">
        {/* Timeline Column */}
        <div className="space-y-8 lg:col-span-8">
          {groupedByRound.length === 0 ? (
            <div className="glass-panel rounded-2xl p-10 text-center text-sm text-slate-400">
              No turns match the active round/agent filter. Try resetting filters or advancing
              playback.
            </div>
          ) : (
            groupedByRound.map((group) => (
              <section key={group.round} className="space-y-4">
                {/* Round Banner */}
                <div className="flex items-center gap-3">
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-violet-500/35 bg-violet-500/15 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-violet-200">
                    Round {group.round}
                  </span>
                  <h2 className="font-display text-base font-semibold text-slate-100 sm:text-lg">
                    {group.title}
                  </h2>
                  <div className="h-px flex-1 bg-gradient-to-r from-slate-700/80 to-transparent" />
                </div>

                {/* Vertical Timeline Turns */}
                <div className="relative space-y-4 pl-6 sm:pl-9">
                  {/* Glowing Spine */}
                  <div
                    className="pointer-events-none absolute bottom-4 left-2.5 top-4 w-px bg-gradient-to-b from-cyan-500/40 via-slate-700/60 to-violet-500/30 sm:left-3.5"
                    aria-hidden="true"
                  />

                  {group.items.map((turn) => {
                    const meta = AGENTS_META[turn.agent_id];
                    const relation = getRelationMeta(turn.relation);
                    const targetTurn = turn.target_turn_id
                      ? turnLookup.get(turn.target_turn_id)
                      : undefined;
                    const targetMeta = turn.target_agent_id
                      ? AGENTS_META[turn.target_agent_id]
                      : targetTurn
                        ? AGENTS_META[targetTurn.agent_id]
                        : undefined;
                    const isHighlighted = highlightedTurnId === turn.id;
                    const isCurrentActive = isPlaying && activeTurn?.id === turn.id;

                    return (
                      <article
                        key={turn.id}
                        ref={(el) => {
                          turnRefs.current[turn.id] = el;
                        }}
                        className={`glass-panel relative rounded-2xl p-5 transition-all duration-300 animate-fade-in-up ${
                          isHighlighted ? 'turn-highlight !border-cyan-400/80' : ''
                        } ${isCurrentActive ? 'ring-1 ring-cyan-400/50' : ''}`}
                      >
                        {/* Timeline node dot */}
                        <span
                          className="absolute -left-[19px] top-6 h-3 w-3 rounded-full border-2 border-obsidian-950 sm:-left-[27px]"
                          style={{
                            backgroundColor: meta.color,
                            boxShadow: `0 0 12px ${meta.color}99`,
                          }}
                          aria-hidden="true"
                        />

                        {/* Turn Header */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <AgentAvatar agentId={turn.agent_id} size="sm" pulse={isCurrentActive} />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-display text-sm font-bold text-white">
                                  {turn.agent_name}
                                </span>
                                <span
                                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${relation.className}`}
                                >
                                  {relation.label}
                                </span>
                              </div>
                              <p className="font-mono text-[10px] text-slate-500">
                                Turn #{turn.order} · {meta.archetype}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Referenced Previous Argument */}
                        {targetMeta && (
                          <button
                            type="button"
                            onClick={() => targetTurn && handleJumpToTurn(targetTurn.id)}
                            disabled={!targetTurn}
                            className="mt-3 flex w-full items-start gap-2 rounded-xl border border-slate-700/70 bg-obsidian-950/75 px-3 py-2 text-left text-xs transition hover:border-cyan-500/45 disabled:cursor-default"
                          >
                            <CornerDownRight
                              className="mt-0.5 h-3.5 w-3.5 shrink-0"
                              style={{ color: targetMeta.color }}
                            />
                            <div className="min-w-0">
                              <span className="font-medium text-slate-300">
                                {turn.relation === 'agree'
                                  ? 'Agreeing with '
                                  : turn.relation === 'build_on'
                                    ? 'Building on '
                                    : turn.relation === 'disagree' || turn.relation === 'challenge'
                                      ? 'Challenging '
                                      : 'Responding to '}
                                <span style={{ color: targetMeta.color }}>{targetMeta.name}</span>
                                {targetTurn && (
                                  <span className="ml-1 font-mono text-[10px] text-slate-500">
                                    (Turn #{targetTurn.order})
                                  </span>
                                )}
                              </span>
                              {(turn.target_excerpt || targetTurn?.key_point) && (
                                <p className="mt-0.5 truncate italic text-slate-400">
                                  “{turn.target_excerpt || targetTurn?.key_point}”
                                </p>
                              )}
                            </div>
                          </button>
                        )}

                        {/* Spoken Argument */}
                        <p className="mt-3.5 text-sm leading-relaxed text-slate-200">
                          {turn.argument}
                        </p>

                        {/* Key Point / Shift Note */}
                        {(turn.key_point || turn.shift_note) && (
                          <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-800/75 pt-3">
                            {turn.key_point && (
                              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-obsidian-950/70 px-2.5 py-1 text-[11px] text-slate-300">
                                <span
                                  className="h-1.5 w-1.5 rounded-full"
                                  style={{ backgroundColor: meta.color }}
                                />
                                {turn.key_point}
                              </span>
                            )}
                            {turn.shift_note && (
                              <span className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-2.5 py-1 text-[11px] text-cyan-200">
                                <Sparkles className="h-3 w-3 text-cyan-300" />
                                {turn.shift_note}
                              </span>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>

        {/* Sticky Intelligence Sidebar */}
        <aside className="space-y-5 lg:col-span-4">
          <div className="lg:sticky lg:top-24 space-y-5">
            {/* Debate Dynamics Pulse */}
            <div className="glass-panel rounded-3xl p-5">
              <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-200">
                Debate Dynamics
              </h2>

              <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.08] p-3">
                  <ThumbsUp className="mx-auto h-4 w-4 text-emerald-300" />
                  <p className="mt-1.5 font-mono text-lg font-bold text-white">
                    {stats.agreements}
                  </p>
                  <p className="text-[10px] text-emerald-200/80">Alignments</p>
                </div>
                <div className="rounded-xl border border-rose-500/20 bg-rose-500/[0.08] p-3">
                  <Swords className="mx-auto h-4 w-4 text-rose-300" />
                  <p className="mt-1.5 font-mono text-lg font-bold text-white">
                    {stats.disagreements}
                  </p>
                  <p className="text-[10px] text-rose-200/80">Challenges</p>
                </div>
                <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/[0.08] p-3">
                  <RefreshCw className="mx-auto h-4 w-4 text-cyan-300" />
                  <p className="mt-1.5 font-mono text-lg font-bold text-white">{stats.shifts}</p>
                  <p className="text-[10px] text-cyan-200/80">Shifts</p>
                </div>
              </div>

              {/* Active Speaker Spotlight */}
              {activeTurn && (
                <div className="mt-4 rounded-2xl border border-slate-800 bg-obsidian-950/75 p-4">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
                    Latest Speaker · Turn #{activeTurn.order}
                  </p>
                  <div className="mt-2.5 flex items-center gap-3">
                    <AgentAvatar agentId={activeTurn.agent_id} size="sm" pulse={isPlaying} />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">
                        {activeTurn.agent_name}
                      </p>
                      <p className="truncate text-[11px] text-slate-400">
                        Round {activeTurn.round}: {activeTurn.round_title}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Direct Exchanges Map */}
              {stats.exchanges.length > 0 && (
                <div className="mt-4">
                  <p className="mb-2 font-mono text-[10px] uppercase tracking-widest text-slate-500">
                    Cross-Examination Links
                  </p>
                  <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                    {stats.exchanges.map((ex, idx) => {
                      const from = AGENTS_META[ex.from];
                      const to = AGENTS_META[ex.to];
                      const rel = getRelationMeta(ex.relation);
                      return (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-obsidian-950/55 px-2.5 py-1.5 text-[11px]"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span style={{ color: from.color }} className="font-medium truncate">
                              {from.shortName}
                            </span>
                            <ArrowRight className="h-3 w-3 shrink-0 text-slate-600" />
                            <span style={{ color: to.color }} className="font-medium truncate">
                              {to.shortName}
                            </span>
                          </div>
                          <span className={`shrink-0 rounded border px-1.5 py-0.5 text-[9px] ${rel.className}`}>
                            {rel.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* CTA to Verdict */}
            <div className="glass-panel rounded-2xl border-cyan-500/25 p-5">
              <div className="flex items-center gap-2 text-cyan-300">
                <Award className="h-4 w-4" />
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider">
                  Synthesis Ready
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                Review the calibrated recommendation, confidence charts, risks matrix, and execution
                roadmap.
              </p>
              <button
                type="button"
                onClick={onViewVerdict}
                className="btn-primary mt-4 w-full !text-xs"
              >
                Open Final Verdict Dashboard
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
