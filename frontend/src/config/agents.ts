import type { AgentId } from '../types/council';

export interface AgentMeta {
  id: AgentId;
  name: string;
  shortName: string;
  archetype: string;
  lens: string;
  description: string;
  signatureQuestion: string;
  color: string;
  softBg: string;
  border: string;
  text: string;
  badgeBg: string;
  barClass: string;
  ringStroke: string;
  glowShadow: string;
  loadingStage: string;
}

export const AGENT_ORDER: AgentId[] = [
  'optimist',
  'critic',
  'scientist',
  'economist',
  'strategist',
];

export const AGENTS_META: Record<AgentId, AgentMeta> = {
  optimist: {
    id: 'optimist',
    name: 'The Optimist',
    shortName: 'Optimist',
    archetype: 'Upside Architect',
    lens: 'Momentum & Asymmetric Growth',
    description:
      'Surfaces breakthrough possibilities, compounding tailwinds, and hidden leverage others dismiss too quickly.',
    signatureQuestion: 'What becomes possible if this works even 2x better than expected?',
    color: '#10b981',
    softBg: 'bg-emerald-500/10',
    border: 'border-emerald-500/30',
    text: 'text-emerald-300',
    badgeBg: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    barClass: 'bg-gradient-to-r from-emerald-500 to-teal-300',
    ringStroke: '#10b981',
    glowShadow: '0 0 28px -8px rgba(16, 185, 129, 0.45)',
    loadingStage: 'Scanning upside pathways',
  },
  critic: {
    id: 'critic',
    name: 'The Critic',
    shortName: 'Critic',
    archetype: 'Red-Team Sentinel',
    lens: 'Failure Modes & Blind Spots',
    description:
      'Stress-tests fragile assumptions, exposes hidden downsides, and identifies ways a plan can unravel under pressure.',
    signatureQuestion: 'Which single flawed assumption silently breaks the entire decision?',
    color: '#f43f5e',
    softBg: 'bg-rose-500/10',
    border: 'border-rose-500/30',
    text: 'text-rose-300',
    badgeBg: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    barClass: 'bg-gradient-to-r from-rose-500 to-pink-300',
    ringStroke: '#f43f5e',
    glowShadow: '0 0 28px -8px rgba(244, 63, 94, 0.45)',
    loadingStage: 'Stress-testing edge cases',
  },
  scientist: {
    id: 'scientist',
    name: 'The Scientist',
    shortName: 'Scientist',
    archetype: 'Empirical Analyst',
    lens: 'Evidence & Falsifiability',
    description:
      'Separates intuition from proof, frames testable hypotheses, and insists on fast measurable signals before scaling.',
    signatureQuestion: 'What is the cheapest experiment that proves or disproves our thesis?',
    color: '#06b6d4',
    softBg: 'bg-cyan-500/10',
    border: 'border-cyan-500/30',
    text: 'text-cyan-300',
    badgeBg: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
    barClass: 'bg-gradient-to-r from-cyan-500 to-sky-300',
    ringStroke: '#06b6d4',
    glowShadow: '0 0 28px -8px rgba(6, 182, 212, 0.45)',
    loadingStage: 'Framing testable hypotheses',
  },
  economist: {
    id: 'economist',
    name: 'The Economist',
    shortName: 'Economist',
    archetype: 'Capital Allocator',
    lens: 'Unit Economics & Trade-offs',
    description:
      'Evaluates runway, payback windows, incentives, marginal returns, and opportunity cost across constrained resources.',
    signatureQuestion: 'Is this the highest-return use of your scarce capital and time?',
    color: '#f59e0b',
    softBg: 'bg-amber-500/10',
    border: 'border-amber-500/30',
    text: 'text-amber-300',
    badgeBg: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    barClass: 'bg-gradient-to-r from-amber-500 to-yellow-300',
    ringStroke: '#f59e0b',
    glowShadow: '0 0 28px -8px rgba(245, 158, 11, 0.45)',
    loadingStage: 'Modeling capital constraints',
  },
  strategist: {
    id: 'strategist',
    name: 'The Strategist',
    shortName: 'Strategist',
    archetype: 'Systems Tactician',
    lens: 'Timing, Sequencing & Moat',
    description:
      'Connects competing perspectives into phased moves, weighing optionality, competitive positioning, and second-order effects.',
    signatureQuestion: 'Which sequence of moves preserves optionality while building durable advantage?',
    color: '#8b5cf6',
    softBg: 'bg-violet-500/10',
    border: 'border-violet-500/30',
    text: 'text-violet-300',
    badgeBg: 'bg-violet-500/15 text-violet-300 border-violet-500/35',
    barClass: 'bg-gradient-to-r from-violet-500 to-indigo-300',
    ringStroke: '#8b5cf6',
    glowShadow: '0 0 28px -8px rgba(139, 92, 246, 0.45)',
    loadingStage: 'Evaluating sequencing options',
  },
};

export function resolveAgentId(raw: string | undefined | null): AgentId {
  const normalized = (raw ?? '').toLowerCase().trim();
  if (normalized.includes('optimist')) return 'optimist';
  if (normalized.includes('critic') || normalized.includes('skeptic')) return 'critic';
  if (normalized.includes('scientist') || normalized.includes('analyst')) return 'scientist';
  if (normalized.includes('economist') || normalized.includes('finance')) return 'economist';
  if (normalized.includes('strategist') || normalized.includes('strategy')) return 'strategist';
  return 'strategist';
}

export const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Frame the Decision',
    description:
      'Capture the core question, situational context, and hard constraints so every mind evaluates identical boundaries.',
  },
  {
    step: '02',
    title: 'Parallel Analysis',
    description:
      'Five specialized personas independently construct positions, confidence scores, risk maps, and upside cases.',
  },
  {
    step: '03',
    title: 'Adversarial Debate',
    description:
      'Agents cross-examine assumptions across rounds, directly challenging fragile claims and converging where evidence aligns.',
  },
  {
    step: '04',
    title: 'Synthesized Verdict',
    description:
      'Receive a calibrated recommendation, weighted confidence, unresolved disagreements, and concrete execution milestones.',
  },
];
