import { CheckCircle2, MinusCircle, XCircle } from 'lucide-react';
import type { AgentPosition } from '../../types/council';

interface PositionBadgeProps {
  position: AgentPosition;
  compact?: boolean;
}

export function PositionBadge({ position, compact = false }: PositionBadgeProps) {
  const config =
    position === 'Support'
      ? {
          icon: CheckCircle2,
          cls: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300',
        }
      : position === 'Oppose'
        ? {
            icon: XCircle,
            cls: 'border-rose-500/35 bg-rose-500/15 text-rose-300',
          }
        : {
            icon: MinusCircle,
            cls: 'border-amber-500/35 bg-amber-500/15 text-amber-300',
          };

  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${config.cls} ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      }`}
    >
      <Icon className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
      {position}
    </span>
  );
}
