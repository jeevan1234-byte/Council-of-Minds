import {
  Fragment,
  useCallback,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { ArrowRight, CircleDot, Swords } from 'lucide-react';
import { AGENT_META, KIND_META, ROLE_ORDER, type AgentMeta } from '../../config/agents';
import {
  accentVars,
  cx,
  kindLabel,
  normaliseName,
  resolveSpeaker,
  roleFromName,
  roundTitle,
  kindsInRound,
  sameAgent,
  sortAgents,
  toPercent,
} from '../../lib/council';
import type {
  AgentRole,
  AgentView,
  DebateKind,
  DebateMessage,
  DebateResponse,
  ResponseSource,
  SessionPhase,
} from '../../types/council';
import { AgentCard, type CardState } from './AgentCard';
import { ConnectorLayer } from './ConnectorLayer';
import { LogoMark } from '../ui/Logo';

function findAgent(name: string | null | undefined, agents: AgentView[]): AgentView | null {
  if (!name) return null;
  const byRole = roleFromName(name);
  return (
    agents.find((agent) => sameAgent(agent.name, name)) ??
    (byRole ? agents.find((agent) => agent.role === byRole) ?? null : null)
  );
}

function targetLabel(kind: DebateKind, fromShort: string): string {
  switch (kind) {
    case 'challenge':
      return `Challenged by ${fromShort}`;
    case 'rebuttal':
      return `Replying to ${fromShort}`;
    case 'synthesis':
      return `Synthesised by ${fromShort}`;
    case 'closing':
      return `Closing to ${fromShort}`;
    default:
      return `Addressed by ${fromShort}`;
  }
}

function standaloneVerb(kind: DebateKind): string {
  switch (kind) {
    case 'opening':
      return 'delivers an opening statement';
    case 'challenge':
      return 'raises a challenge';
    case 'rebuttal':
      return 'delivers a rebuttal';
    case 'synthesis':
      return 'synthesises the debate';
    case 'closing':
      return 'delivers a closing statement';
    default:
      return 'makes a statement';
  }
}

const FALLBACK_META: Pick<AgentMeta, 'accent' | 'rgb' | 'soft'> = {
  accent: '#8b9bff',
  rgb: '139 155 255',
  soft: '#dbe3ff',
};

export interface CouncilArenaProps {
  phase: SessionPhase;
  source: ResponseSource | null;
  response: DebateResponse | null;
  replayIndex: number;
  activeMessage: DebateMessage | null;
}

export function CouncilArena({
  phase,
  source,
  response,
  replayIndex,
  activeMessage,
}: CouncilArenaProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cardEls = useRef<Partial<Record<AgentRole, HTMLDivElement | null>>>({});
  const [layoutTick, setLayoutTick] = useState(0);

  const registerCard = useCallback((role: AgentRole, el: HTMLDivElement | null) => {
    const previous = cardEls.current[role] ?? null;
    if (previous === el) return;
    cardEls.current[role] = el;
    setLayoutTick((tick) => tick + 1);
  }, []);

  const refCallbacks = useMemo(() => {
    const map = {} as Record<AgentRole, (el: HTMLDivElement | null) => void>;
    for (const role of ROLE_ORDER) {
      map[role] = (el) => registerCard(role, el);
    }
    return map;
  }, [registerCard]);

  const agents = useMemo(() => (response ? sortAgents(response.agents) : []), [response]);
  const standard =
    agents.length === 5 && ROLE_ORDER.every((role) => agents.some((agent) => agent.role === role));
  const topAgents = standard ? agents.filter((a) => a.role === 'optimist' || a.role === 'critic') : [];
  const bottomAgents = standard ? agents.filter((a) => a.role !== 'optimist' && a.role !== 'critic') : [];

  const replaying = phase === 'replaying' && Boolean(activeMessage);
  const isVerdict = phase === 'verdict';

  const speakerAgent = replaying ? findAgent(activeMessage?.speaker, agents) : null;
  const targetAgent = replaying ? findAgent(activeMessage?.target, agents) : null;
  const speakerName = activeMessage?.speaker ?? '';
  const targetName = activeMessage?.target ?? null;

  const speakerRole: AgentRole | null = replaying
    ? speakerAgent?.role ?? roleFromName(speakerName)
    : null;
  const targetRole: AgentRole | null = replaying && targetName
    ? targetAgent?.role ?? roleFromName(targetName)
    : null;
  const speakerMeta = speakerRole ? AGENT_META[speakerRole] : null;
  const targetMeta = targetRole ? AGENT_META[targetRole] : null;

  const speakerIdentity = replaying ? resolveSpeaker(speakerName, agents) : null;
  const targetIdentity = replaying && targetName ? resolveSpeaker(targetName, agents) : null;

  // Last revealed turn per speaker, used for subtle "spoke in round N" states.
  const lastBySpeaker = new Map<string, DebateMessage>();
  if (response) {
    for (const message of response.debate.slice(0, replayIndex)) {
      lastBySpeaker.set(normaliseName(message.speaker), message);
    }
  }

  const cardState = (agent: AgentView): { state: CardState; label: string; dimmed: boolean } => {
    if (replaying && activeMessage) {
      const isSpeaker = speakerRole === agent.role && (!speakerAgent || sameAgent(speakerAgent.name, agent.name));
      if (isSpeaker) {
        return { state: 'speaking', label: `Speaking · ${kindLabel(activeMessage.kind)}`, dimmed: false };
      }
      const isTarget = targetRole === agent.role && (!targetAgent || sameAgent(targetAgent.name, agent.name));
      if (isTarget) {
        return {
          state: 'target',
          label: targetLabel(activeMessage.kind, speakerIdentity?.shortName ?? 'the council'),
          dimmed: false,
        };
      }
      const last = lastBySpeaker.get(normaliseName(agent.name));
      if (last) {
        return { state: 'idle', label: `Spoke in round ${Math.max(1, last.round)}`, dimmed: true };
      }
      return { state: 'idle', label: 'Listening', dimmed: true };
    }
    if (isVerdict) {
      return { state: 'done', label: `Verdict delivered · ${toPercent(agent.confidence)}% confidence`, dimmed: false };
    }
    if (phase === 'error') {
      return { state: 'idle', label: 'Session interrupted', dimmed: true };
    }
    return { state: 'idle', label: 'Awaiting brief', dimmed: true };
  };

  // Header copy
  const total = response?.debate.length ?? 0;
  let title = 'The council is waiting';
  if (replaying && activeMessage) {
    title = roundTitle(kindsInRound(response?.debate ?? [], activeMessage.round));
  } else if (isVerdict) {
    title = 'Deliberation complete';
  } else if (phase === 'error') {
    title = 'Session interrupted';
  }

  let turnChip: string | null = null;
  if (replaying) turnChip = `Turn ${Math.min(replayIndex, total)} / ${total}`;
  else if (isVerdict) turnChip = `${total} turn${total === 1 ? '' : 's'} replayed`;

  // Core banner
  let coreTitle = 'Council in standby';
  let coreActive = false;
  let coreVars: CSSProperties = accentVars(FALLBACK_META);
  let coreBody: ReactNode = (
    <span>Five agents await your brief. State a decision to convene the council.</span>
  );

  if (replaying && activeMessage) {
    coreActive = true;
    coreVars = accentVars(speakerMeta ?? FALLBACK_META);
    coreTitle = `Round ${activeMessage.round} · ${kindLabel(activeMessage.kind)}`;
    const fromNode = (
      <span
        className="core-chip"
        style={accentVars(speakerMeta ?? FALLBACK_META)}
      >
        <i aria-hidden="true" />
        {speakerIdentity?.shortName ?? speakerName}
      </span>
    );
    if (targetIdentity && targetName && targetRole) {
      coreBody = (
        <>
          {fromNode}
          <span className="text-slate-400">{KIND_META[activeMessage.kind].verb}</span>
          <span className="core-chip" style={accentVars(targetMeta ?? FALLBACK_META)}>
            <i aria-hidden="true" />
            {targetIdentity.shortName}
          </span>
        </>
      );
    } else if (targetIdentity && targetName) {
      coreBody = (
        <>
          {fromNode}
          <span className="text-slate-400">{KIND_META[activeMessage.kind].verb}</span>
          <span className="font-medium text-slate-200">{targetIdentity.shortName}</span>
        </>
      );
    } else {
      coreBody = (
        <>
          {fromNode}
          <span className="text-slate-400">{standaloneVerb(activeMessage.kind)}</span>
        </>
      );
    }
  } else if (isVerdict && response) {
    coreTitle = 'Deliberation complete';
    coreVars = accentVars(FALLBACK_META);
    coreBody = (
      <>
        <span className="inline-flex items-center gap-1.5 text-slate-200">
          <CircleDot className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
          {total} turn{total === 1 ? '' : 's'} replayed
        </span>
        <span className="text-slate-500" aria-hidden="true">·</span>
        <span className="text-slate-400">Verdict ready below</span>
      </>
    );
  } else if (phase === 'error') {
    coreTitle = 'No result';
    coreBody = <span>The request did not complete. See the error panel below.</span>;
  }

  const core = (
    <div className="arena-core-slot" key="core">
      <div className="council-core" data-active={coreActive ? 'true' : 'false'} style={coreVars}>
        <span className="core-orb" aria-hidden="true">
          <LogoMark size={22} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="core-title">{coreTitle}</p>
          <div className="core-text">{coreBody}</div>
        </div>
        {replaying && activeMessage && (
          <span className="hidden flex-none items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-slate-400 sm:inline-flex">
            <Swords className="h-3 w-3" aria-hidden="true" />
            {kindLabel(activeMessage.kind)}
          </span>
        )}
      </div>
    </div>
  );

  const renderSlot = (agent: AgentView, slotClass: string, key: string) => {
    const info = cardState(agent);
    return (
      <div
        key={key}
        ref={refCallbacks[agent.role]}
        className={cx('arena-slot', slotClass)}
      >
        <AgentCard agent={agent} state={info.state} statusLabel={info.label} dimmed={info.dimmed} />
      </div>
    );
  };

  return (
    <section
      className="room-arena glass-deep relative flex flex-col overflow-hidden rounded-3xl"
      aria-label="Council arena"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_45%_at_50%_0%,rgba(109,124,255,0.16),transparent_70%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-ion-300/60 to-transparent"
        aria-hidden="true"
      />

      <header className="relative flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-white/[0.07] px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="eyebrow flex items-center gap-1.5">
            <Swords className="h-3 w-3 text-ion-300" aria-hidden="true" />
            Council Arena
          </p>
          <h2 className="mt-0.5 truncate font-display text-[17px] font-semibold tracking-[-0.015em] text-white sm:text-lg">
            {title}
          </h2>
        </div>
        <div className="flex flex-none flex-wrap items-center justify-end gap-1.5">
          {source === 'demo' ? (
            <span className="badge badge-demo">Demo replay</span>
          ) : source === 'live' ? (
            <span className="badge badge-live">Live response</span>
          ) : null}
          {turnChip && (
            <span className="badge badge-muted">
              {turnChip}
              {replaying && <ArrowRight className="h-3 w-3" aria-hidden="true" />}
            </span>
          )}
        </div>
      </header>

      <div className="arena-body px-3 py-3 sm:px-4 sm:py-4">
        {agents.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
            <LogoMark size={44} className="opacity-60" />
            <p className="max-w-xs text-sm leading-relaxed text-slate-400">
              Nothing on the agenda yet. Describe a real decision in the brief and the five
              agents will take their seats.
            </p>
          </div>
        ) : (
          <div ref={containerRef} className="arena-grid">
            <ConnectorLayer
              containerRef={containerRef}
              cardEls={cardEls}
              fromRole={speakerRole}
              toRole={targetRole}
              layoutTick={layoutTick}
              active={replaying}
            />

            {standard ? (
              <>
                {topAgents.map((agent) =>
                  renderSlot(agent, 'arena-slot--top', `${agent.role}:${agent.name}`),
                )}
                {core}
                {bottomAgents.map((agent, index) =>
                  renderSlot(
                    agent,
                    cx('arena-slot--bottom', index === bottomAgents.length - 1 && 'arena-slot--last'),
                    `${agent.role}:${agent.name}`,
                  ),
                )}
              </>
            ) : (
              <>
                {agents.map((agent, index) => (
                  <Fragment key={`${agent.role}:${agent.name}`}>
                    {index === Math.ceil(agents.length / 2) ? core : null}
                    {renderSlot(agent, 'arena-slot--wide', `${agent.role}:${agent.name}`)}
                  </Fragment>
                ))}
                {agents.length === 1 ? core : null}
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
