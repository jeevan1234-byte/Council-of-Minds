import { CheckCircle2, Circle, Crosshair, Volume2 } from 'lucide-react';
import { AGENT_META } from '../../config/agents';
import {
  accentVars,
  cx,
  stanceLabel,
  toPercent,
} from '../../lib/council';
import type { AgentView } from '../../types/council';
import { AgentAvatar } from '../ui/AgentAvatar';

export type CardState = 'idle' | 'speaking' | 'target' | 'done';

export function AgentCard({
  agent,
  state,
  statusLabel,
  dimmed = false,
}: {
  agent: AgentView;
  state: CardState;
  statusLabel: string;
  dimmed?: boolean;
}) {
  const meta = AGENT_META[agent.role];
  const percent = toPercent(agent.confidence);
  const StatusIcon =
    state === 'speaking'
      ? Volume2
      : state === 'target'
        ? Crosshair
        : state === 'done'
          ? CheckCircle2
          : Circle;

  return (
    <article
      className={cx(
        'agent-card',
        state === 'idle' && dimmed && 'is-idle',
        state === 'speaking' && 'is-speaking',
        state === 'target' && 'is-target',
      )}
      data-state={state}
      style={accentVars(meta)}
      aria-label={`${agent.name}, ${meta.archetype}. Stance: ${stanceLabel(agent.stance)}. Confidence ${percent} percent. ${statusLabel}`}
    >
      <div className="agent-card__avatar">
        <AgentAvatar role={agent.role} size={54} speaking={state === 'speaking'} />
        {state === 'speaking' && (
          <span className="agent-wave" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
        )}
      </div>

      <div className="agent-card__body">
        <div className="agent-card__id">
          <h3 className="agent-card__name" title={agent.name}>
            {agent.name}
          </h3>
          <p className="agent-card__archetype">{meta.archetype}</p>
        </div>

        <p className="agent-desc" title={agent.argument}>
          {agent.argument}
        </p>

        <div className="agent-card__meta">
          <span className="stance-chip" data-stance={agent.stance}>
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: 'var(--accent)' }}
              aria-hidden="true"
            />
            {stanceLabel(agent.stance)}
          </span>
          <span className="agent-card__conf" aria-hidden="true">
            {percent}%
          </span>
        </div>

        <div
          className="agent-conf-track"
          role="progressbar"
          aria-label={`${agent.name} analysis confidence`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <span style={{ width: `${percent}%` }} />
        </div>

        <p className="agent-card__status" data-state={state}>
          <StatusIcon className="h-3 w-3 flex-none" strokeWidth={2.2} aria-hidden="true" />
          <span>{statusLabel}</span>
        </p>
      </div>
    </article>
  );
}
