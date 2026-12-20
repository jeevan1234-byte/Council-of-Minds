import { AGENTS_META } from '../../config/agents';
import type { AgentAnalysis } from '../../types/council';
import { PositionBadge } from '../common/PositionBadge';

interface ConfidenceComparisonChartProps {
  agents: AgentAnalysis[];
}

export function ConfidenceComparisonChart({ agents }: ConfidenceComparisonChartProps) {
  return (
    <div className="space-y-3.5">
      {agents.map((agent) => {
        const meta = AGENTS_META[agent.id];
        return (
          <div key={agent.id} className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: meta.color }}
                />
                <span className="truncate font-medium text-slate-200">{agent.name}</span>
                <PositionBadge position={agent.position} compact />
              </div>
              <span className="font-mono font-semibold text-slate-100">
                {agent.confidence}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/80">
              <div
                className={`h-full rounded-full transition-all duration-700 ${meta.barClass}`}
                style={{ width: `${agent.confidence}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
