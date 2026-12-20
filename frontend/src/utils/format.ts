import type { AgentAnalysis, AgentPosition, CouncilSession, DebateRelation } from '../types/council';

export function clampConfidence(value: unknown, fallback = 50): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  // Normalize 0..1 fractional scores to 0..100
  const scaled = num > 0 && num <= 1 ? num * 100 : num;
  return Math.max(0, Math.min(100, Math.round(scaled)));
}

export function normalizePosition(raw: unknown): AgentPosition {
  const text = String(raw ?? '').toLowerCase().trim();
  if (
    text.includes('support') ||
    text.includes('favor') ||
    text.includes('yes') ||
    text.includes('proceed') ||
    text === 'for' ||
    text === 'pro'
  ) {
    return 'Support';
  }
  if (
    text.includes('oppose') ||
    text.includes('against') ||
    text.includes('reject') ||
    text.includes('no') ||
    text.includes('con')
  ) {
    return 'Oppose';
  }
  return 'Neutral';
}

export function normalizeRelation(raw: unknown): DebateRelation {
  const text = String(raw ?? '').toLowerCase().trim();
  if (text.includes('open') || text.includes('initial')) return 'opening';
  if (text.includes('disagree') || text.includes('oppose') || text.includes('rebut')) return 'disagree';
  if (text.includes('challenge') || text.includes('question') || text.includes('pushback')) return 'challenge';
  if (text.includes('build') || text.includes('extend') || text.includes('refine')) return 'build_on';
  if (text.includes('agree') || text.includes('support') || text.includes('concur') || text.includes('endorse')) {
    return 'agree';
  }
  if (text.includes('nuance') || text.includes('caveat') || text.includes('partial')) return 'nuance';
  return 'nuance';
}

export function getRelationMeta(relation: DebateRelation): {
  label: string;
  className: string;
} {
  switch (relation) {
    case 'opening':
      return {
        label: 'Opening',
        className: 'bg-slate-700/50 text-slate-200 border-slate-600/60',
      };
    case 'agree':
      return {
        label: 'Agree',
        className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
      };
    case 'build_on':
      return {
        label: 'Build On',
        className: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
      };
    case 'disagree':
      return {
        label: 'Disagree',
        className: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
      };
    case 'challenge':
      return {
        label: 'Challenge',
        className: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
      };
    case 'nuance':
      return {
        label: 'Nuance',
        className: 'bg-violet-500/15 text-violet-300 border-violet-500/35',
      };
  }
}

export function getStanceStats(agents: AgentAnalysis[]) {
  const counts = { Support: 0, Neutral: 0, Oppose: 0 };
  let totalConfidence = 0;

  for (const agent of agents) {
    counts[agent.position] += 1;
    totalConfidence += agent.confidence;
  }

  const averageConfidence = agents.length > 0 ? Math.round(totalConfidence / agents.length) : 0;
  return { counts, averageConfidence };
}

export function formatElapsed(ms: number): string {
  const totalSeconds = Math.max(0, ms / 1000);
  if (totalSeconds < 60) {
    return `${totalSeconds.toFixed(1)}s`;
  }
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${mins}m ${secs.toString().padStart(2, '0')}s`;
}

export function buildSummaryMarkdown(session: CouncilSession): string {
  const { request, response, source } = session;
  const tag =
    source === 'demo'
      ? '[DEMO MODE — Simulated output, not live AI]'
      : '[LIVE API SESSION]';
  const lines: string[] = [
    `# Council of Minds — Decision Brief`,
    `${tag}`,
    ``,
    `**Session ID:** \`${response.session_id}\``,
    `**Decision:** ${request.decision}`,
  ];
  if (request.context) lines.push(`**Context:** ${request.context}`);
  if (request.constraints.length > 0) {
    lines.push(`**Constraints:** ${request.constraints.join(' · ')}`);
  }
  lines.push(
    ``,
    `## Final Verdict: ${response.verdict.decision_label} (${response.verdict.overall_confidence}% confidence)`,
    response.verdict.recommendation,
    ``,
    response.verdict.summary,
    ``,
    `## Recommended Next Steps`,
    ...response.verdict.next_steps.map(
      (s) => `${s.step}. **${s.title}**${s.timeframe ? ` (${s.timeframe})` : ''}: ${s.detail}`,
    ),
  );
  return lines.join('\n');
}

export function downloadSessionJson(session: CouncilSession): void {
  const blob = new Blob([JSON.stringify(session, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `council-${session.response.session_id}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
