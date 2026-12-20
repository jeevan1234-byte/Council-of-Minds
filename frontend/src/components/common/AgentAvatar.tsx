import {
  Compass,
  FlaskConical,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { AGENTS_META } from '../../config/agents';
import type { AgentId } from '../../types/council';

interface AgentAvatarProps {
  agentId: AgentId;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  pulse?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<AgentAvatarProps['size']>, { box: string; icon: string }> = {
  xs: { box: 'h-6 w-6 rounded-lg', icon: 'h-3.5 w-3.5' },
  sm: { box: 'h-8 w-8 rounded-lg', icon: 'h-4 w-4' },
  md: { box: 'h-10 w-10 rounded-xl', icon: 'h-5 w-5' },
  lg: { box: 'h-12 w-12 rounded-2xl', icon: 'h-6 w-6' },
};

export function AgentAvatar({ agentId, size = 'md', pulse = false }: AgentAvatarProps) {
  const meta = AGENTS_META[agentId];
  const dims = SIZE_CLASSES[size];

  const Icon =
    agentId === 'optimist'
      ? Sparkles
      : agentId === 'critic'
        ? ShieldAlert
        : agentId === 'scientist'
          ? FlaskConical
          : agentId === 'economist'
            ? TrendingUp
            : Compass;

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center border ${dims.box} ${meta.softBg} ${meta.border} ${meta.text}`}
      style={{ boxShadow: pulse ? meta.glowShadow : undefined }}
    >
      {pulse && (
        <span
          className="absolute inset-0 animate-ping rounded-[inherit] opacity-25"
          style={{ backgroundColor: meta.color }}
        />
      )}
      <Icon className={`${dims.icon} relative z-10`} strokeWidth={1.9} />
    </div>
  );
}
