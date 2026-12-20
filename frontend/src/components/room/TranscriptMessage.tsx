import { motion } from 'framer-motion';
import { CornerDownRight } from 'lucide-react';
import {
  accentVarsFromIdentity,
  kindLabel,
  resolveSpeaker,
} from '../../lib/council';
import type { AgentView, DebateMessage } from '../../types/council';
import { AgentAvatar } from '../ui/AgentAvatar';

export interface TranscriptMessageProps {
  message: DebateMessage;
  agents: AgentView[];
  index: number;
  total: number;
  /** Highlight the newest turn while replay is still running. */
  current: boolean;
}

const KIND_ICON: Record<DebateMessage['kind'], string> = {
  opening: '◆',
  challenge: '⚔',
  rebuttal: '↺',
  synthesis: '✦',
  closing: '■',
  statement: '•',
};

export function TranscriptMessage({
  message,
  agents,
  index,
  total,
  current,
}: TranscriptMessageProps) {
  const speaker = resolveSpeaker(message.speaker, agents);
  const target = message.target ? resolveSpeaker(message.target, agents) : null;
  const round = Math.max(1, message.round);

  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: 10, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="msg-card"
      data-kind={message.kind}
      style={accentVarsFromIdentity(speaker)}
      aria-label={`Turn ${index + 1} of ${total}. Round ${round}. ${message.kind}. ${speaker.displayName}${target ? ` to ${target.displayName}` : ''}.`}
    >
      <header className="flex items-start gap-2.5">
        <AgentAvatar role={speaker.role} size={34} speaking={current} className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h4 className="truncate text-[13px] font-semibold leading-tight text-white">
              {speaker.displayName}
            </h4>
            <span
              className="font-mono text-[9px] font-medium uppercase tracking-[0.1em]"
              style={{ color: 'var(--accent)' }}
            >
              {speaker.archetype}
            </span>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[9.5px] uppercase tracking-[0.08em] text-slate-500">
            <span>Round {round}</span>
            <span className="text-slate-700" aria-hidden="true">·</span>
            <span className="tabular-nums text-slate-500">
              Turn {index + 1}/{total}
            </span>
          </p>
        </div>
        <span className="kind-badge flex-none" data-kind={message.kind}>
          <span aria-hidden="true">{KIND_ICON[message.kind]}</span>
          {kindLabel(message.kind)}
        </span>
      </header>

      {target && (
        <p
          className="mt-2.5 flex items-center gap-1.5 rounded-lg border border-white/[0.06] bg-black/20 px-2.5 py-1.5 text-[11.5px] leading-snug text-slate-300"
          style={{ borderColor: `rgb(${target.rgb} / 0.22)` }}
        >
          <CornerDownRight className="h-3.5 w-3.5 flex-none" style={{ color: target.accent }} aria-hidden="true" />
          <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-slate-500">To</span>
          <span className="font-semibold" style={{ color: target.soft }}>
            {target.displayName}
          </span>
        </p>
      )}

      <p className="msg-text mt-2.5">{message.message}</p>
    </motion.article>
  );
}
