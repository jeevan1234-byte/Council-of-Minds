import type { CSSProperties } from 'react';
import {
  AGENT_META,
  KIND_META,
  ROLE_ORDER,
  STANCE_META,
  type AgentMeta,
} from '../config/agents';
import type {
  AgentRole,
  AgentView,
  DebateKind,
  DebateMessage,
  Stance,
} from '../types/council';

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Confidence is a 0–1 float in the contract; UI shows whole percentages. */
export function toPercent(confidence: number): number {
  if (!Number.isFinite(confidence)) return 0;
  return Math.round(clamp(confidence, 0, 1) * 100);
}

/** Inline CSS variables that theme any element for an agent. */
export function accentVars(meta: Pick<AgentMeta, 'accent' | 'rgb' | 'soft'>): CSSProperties {
  return {
    '--accent': meta.accent,
    '--accent-rgb': meta.rgb,
    '--accent-soft': meta.soft,
  } as CSSProperties;
}

export function normaliseName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function isAgentRole(value: unknown): value is AgentRole {
  return (
    typeof value === 'string' && (ROLE_ORDER as string[]).includes(value)
  );
}

export function isStance(value: unknown): value is Stance {
  return (
    typeof value === 'string' &&
    ['support', 'oppose', 'neutral', 'mixed'].includes(value)
  );
}

export function isDebateKind(value: unknown): value is DebateKind {
  return (
    typeof value === 'string' &&
    ['opening', 'challenge', 'rebuttal', 'synthesis', 'closing', 'statement'].includes(value)
  );
}

export function sameAgent(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  return normaliseName(a) === normaliseName(b);
}

/** Guess a role from a free-form speaker name (fallback when no agent matched). */
export function roleFromName(name: string): AgentRole | null {
  const token = normaliseName(name);
  if (!token) return null;
  for (const role of ROLE_ORDER) {
    const meta = AGENT_META[role];
    if (
      token === role ||
      token === normaliseName(meta.name) ||
      token === meta.shortName.toLowerCase() ||
      token.includes(role)
    ) {
      return role;
    }
  }
  return null;
}

/** Agents in canonical council order; unknown extra entries keep their relative order. */
export function sortAgents(agents: AgentView[]): AgentView[] {
  const rank = new Map<AgentRole, number>(ROLE_ORDER.map((role, index) => [role, index]));
  return [...agents].sort(
    (a, b) => (rank.get(a.role) ?? 99) - (rank.get(b.role) ?? 99),
  );
}

export interface SpeakerIdentity {
  /** Role used to select avatar art. `null` for non-council speakers. */
  role: AgentRole | null;
  meta: AgentMeta | null;
  accent: string;
  rgb: string;
  soft: string;
  /** Display name shown in the transcript. */
  displayName: string;
  /** Short label used inside compact chips. */
  shortName: string;
  archetype: string;
}

const FALLBACK_IDENTITY: Omit<SpeakerIdentity, 'displayName' | 'shortName'> = {
  role: null,
  meta: null,
  accent: '#9aa8c7',
  rgb: '154 168 199',
  soft: '#dbe4f5',
  archetype: 'Council Member',
};

/** Resolve an agent name from a transcript turn to its persona and styling. */
export function resolveSpeaker(name: string, agents: AgentView[]): SpeakerIdentity {
  const matched =
    agents.find((agent) => sameAgent(agent.name, name)) ??
    agents.find((agent) => roleFromName(name) === agent.role);
  const role = matched?.role ?? roleFromName(name);
  const meta = role ? AGENT_META[role] : null;
  if (!meta) {
    return {
      ...FALLBACK_IDENTITY,
      displayName: name || 'Council Member',
      shortName: name || 'Member',
    };
  }
  return {
    role: meta.role,
    meta,
    accent: meta.accent,
    rgb: meta.rgb,
    soft: meta.soft,
    displayName: matched?.name || name || meta.name,
    shortName: meta.shortName,
    archetype: meta.archetype,
  };
}

export function accentVarsFromIdentity(identity: SpeakerIdentity): CSSProperties {
  return {
    '--accent': identity.accent,
    '--accent-rgb': identity.rgb,
    '--accent-soft': identity.soft,
  } as CSSProperties;
}

export function kindLabel(kind: DebateKind): string {
  return KIND_META[kind].label;
}

export function kindVerb(kind: DebateKind): string {
  return KIND_META[kind].verb;
}

export function stanceLabel(stance: Stance | null | undefined): string {
  return stance ? STANCE_META[stance].label : 'Standby';
}

export function stanceColor(stance: Stance | null | undefined): string {
  return stance ? STANCE_META[stance].color : '#94a3b8';
}

/** Human title for a round, derived from the kinds of turns inside it. */
export function roundTitle(kinds: DebateKind[]): string {
  const present = new Set(kinds);
  const parts: string[] = [];
  if (present.has('opening')) parts.push('Opening Statements');
  if (present.has('challenge') && present.has('rebuttal')) parts.push('Challenges & Rebuttals');
  else if (present.has('challenge')) parts.push('Challenges');
  else if (present.has('rebuttal')) parts.push('Rebuttals');
  if (present.has('synthesis') || present.has('closing')) parts.push('Synthesis & Closing');
  if (present.has('statement') && present.size === 1) parts.push('Statements');
  return parts.join(' · ') || 'Council Statements';
}

/** Chronological round numbers present in the transcript (sorted ascending). */
export function roundsOf(debate: DebateMessage[]): number[] {
  return [...new Set(debate.map((message) => message.round))].sort((a, b) => a - b);
}

export function kindsInRound(debate: DebateMessage[], round: number): DebateKind[] {
  return debate.filter((message) => message.round === round).map((message) => message.kind);
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat(undefined, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

export function confidenceBand(confidence: number): string {
  if (confidence >= 0.8) return 'High confidence';
  if (confidence >= 0.6) return 'Moderate confidence';
  if (confidence >= 0.4) return 'Guarded confidence';
  return 'Low confidence';
}
