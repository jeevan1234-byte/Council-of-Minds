import type { AgentRole, DebateKind, Stance } from '../types/council';

export const ROLE_ORDER: AgentRole[] = [
  'optimist',
  'critic',
  'scientist',
  'economist',
  'strategist',
];

export interface AgentMeta {
  role: AgentRole;
  /** Canonical display name used by the backend engine. */
  name: string;
  /** Short name without the leading "The". */
  shortName: string;
  archetype: string;
  description: string;
  lens: string;
  accent: string;
  /** Space separated RGB triplet for rgb(var(--accent-rgb) / alpha). */
  rgb: string;
  soft: string;
}

export const AGENT_META: Record<AgentRole, AgentMeta> = {
  optimist: {
    role: 'optimist',
    name: 'The Optimist',
    shortName: 'Optimist',
    archetype: 'Upside & Action',
    description: 'Finds the upside and the cheapest realistic way to capture it.',
    lens: 'What could go right — and what has to be true for it to happen?',
    accent: '#f6b73c',
    rgb: '246 183 60',
    soft: '#ffe2a8',
  },
  critic: {
    role: 'critic',
    name: 'The Critic',
    shortName: 'Critic',
    archetype: 'Risk & Scrutiny',
    description: 'Stress-tests assumptions and prices what could go wrong.',
    lens: 'What is the weakest assumption here — and what happens if it fails?',
    accent: '#fb6478',
    rgb: '251 100 120',
    soft: '#ffd0d8',
  },
  scientist: {
    role: 'scientist',
    name: 'The Scientist',
    shortName: 'Scientist',
    archetype: 'Evidence & Method',
    description: 'Separates evidence from opinion and designs the decisive test.',
    lens: 'What do we actually know, and what would change our minds?',
    accent: '#38d3f5',
    rgb: '56 211 245',
    soft: '#c2f1ff',
  },
  economist: {
    role: 'economist',
    name: 'The Economist',
    shortName: 'Economist',
    archetype: 'Costs & Payoffs',
    description: 'Weighs costs, incentives and what else your money could do.',
    lens: 'What does this really cost — and what is the opportunity cost?',
    accent: '#36d99a',
    rgb: '54 217 154',
    soft: '#bdf6e0',
  },
  strategist: {
    role: 'strategist',
    name: 'The Strategist',
    shortName: 'Strategist',
    archetype: 'Options & Leverage',
    description: 'Sequences moves to keep options open and build durable advantage.',
    lens: 'Which move keeps the most options open while evidence is thin?',
    accent: '#a78bfa',
    rgb: '167 139 250',
    soft: '#e2d8ff',
  },
};

export interface StanceMeta {
  label: string;
  color: string;
  rgb: string;
}

export const STANCE_META: Record<Stance, StanceMeta> = {
  support: { label: 'Support', color: '#34d399', rgb: '52 211 153' },
  oppose: { label: 'Oppose', color: '#fb7185', rgb: '251 113 133' },
  mixed: { label: 'Mixed', color: '#fbbf24', rgb: '251 191 36' },
  neutral: { label: 'Neutral', color: '#94a3b8', rgb: '148 163 184' },
};

export interface KindMeta {
  label: string;
  /** Verb used when linking a speaker to a target: "The Critic challenges The Optimist". */
  verb: string;
}

export const KIND_META: Record<DebateKind, KindMeta> = {
  opening: { label: 'Opening', verb: 'addresses' },
  challenge: { label: 'Challenge', verb: 'challenges' },
  rebuttal: { label: 'Rebuttal', verb: 'responds to' },
  synthesis: { label: 'Synthesis', verb: 'synthesises' },
  closing: { label: 'Closing', verb: 'closes to' },
  statement: { label: 'Statement', verb: 'addresses' },
};
