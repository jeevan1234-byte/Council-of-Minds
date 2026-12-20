import type {
  AgentRole,
  AgentView,
  DebateKind,
  DebateMessage,
  DebateResponse,
  Stance,
  Verdict,
} from '../types/council';

export class ResponseShapeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ResponseShapeError';
  }
}

const ROLES: AgentRole[] = ['optimist', 'critic', 'scientist', 'economist', 'strategist'];
const STANCES: Stance[] = ['support', 'oppose', 'neutral', 'mixed'];
const KINDS: DebateKind[] = ['opening', 'challenge', 'rebuttal', 'synthesis', 'closing', 'statement'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

function confidence(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ResponseShapeError(`${field} must be a number between 0 and 1.`);
  }
  return Math.min(1, Math.max(0, value));
}

function parseAgent(raw: unknown, index: number): AgentView {
  if (!isRecord(raw)) throw new ResponseShapeError(`agents[${index}] is not an object.`);
  const role = raw.role;
  if (typeof role !== 'string' || !ROLES.includes(role as AgentRole)) {
    throw new ResponseShapeError(`agents[${index}].role is not a recognised council role.`);
  }
  const name = text(raw.name);
  const argument = text(raw.argument);
  if (!name || !argument) {
    throw new ResponseShapeError(`agents[${index}] is missing a name or argument.`);
  }
  const stance = STANCES.includes(raw.stance as Stance) ? (raw.stance as Stance) : 'neutral';
  return {
    name,
    role: role as AgentRole,
    stance,
    argument,
    confidence: confidence(raw.confidence, `agents[${index}].confidence`),
    key_points: stringList(raw.key_points),
  };
}

function parseMessage(raw: unknown, index: number): DebateMessage {
  if (!isRecord(raw)) throw new ResponseShapeError(`debate[${index}] is not an object.`);
  const speaker = text(raw.speaker);
  const message = text(raw.message);
  if (!speaker || !message) {
    throw new ResponseShapeError(`debate[${index}] is missing a speaker or message.`);
  }
  const roundRaw = raw.round;
  const round =
    typeof roundRaw === 'number' && Number.isFinite(roundRaw)
      ? Math.max(0, Math.trunc(roundRaw))
      : 0;
  const target = text(raw.target);
  const kind = KINDS.includes(raw.kind as DebateKind) ? (raw.kind as DebateKind) : 'statement';
  return {
    round,
    speaker,
    target: target && target.trim() ? target : null,
    message,
    kind,
  };
}

function parseVerdict(raw: unknown): Verdict {
  if (!isRecord(raw)) throw new ResponseShapeError('verdict is missing.');
  const recommendation = text(raw.recommendation);
  const summary = text(raw.summary);
  if (!recommendation || !summary) {
    throw new ResponseShapeError('verdict is missing a recommendation or summary.');
  }
  const dissent = text(raw.dissent);
  return {
    recommendation,
    confidence: confidence(raw.confidence, 'verdict.confidence'),
    summary,
    key_reasons: stringList(raw.key_reasons),
    dissent: dissent && dissent.trim() ? dissent : null,
    next_steps: stringList(raw.next_steps),
  };
}

/**
 * Validates the response at runtime and returns only the fields defined by the
 * shared contract. Unknown extra fields are ignored, matching the backend.
 */
export function parseDebateResponse(raw: unknown): DebateResponse {
  if (!isRecord(raw)) throw new ResponseShapeError('The API response is not a JSON object.');
  const sessionId = text(raw.session_id);
  const decision = text(raw.decision);
  const status = text(raw.status);
  const createdAt = text(raw.created_at);
  if (!sessionId) throw new ResponseShapeError('session_id is missing.');
  if (!decision) throw new ResponseShapeError('decision is missing.');
  if (!status) throw new ResponseShapeError('status is missing.');
  if (!createdAt) throw new ResponseShapeError('created_at is missing.');
  if (!Array.isArray(raw.agents) || raw.agents.length === 0) {
    throw new ResponseShapeError('agents must be a non-empty list.');
  }
  if (raw.debate !== undefined && raw.debate !== null && !Array.isArray(raw.debate)) {
    throw new ResponseShapeError('debate must be a list.');
  }
  return {
    session_id: sessionId,
    status,
    decision,
    agents: raw.agents.map(parseAgent),
    debate: Array.isArray(raw.debate) ? raw.debate.map(parseMessage) : [],
    verdict: parseVerdict(raw.verdict),
    created_at: createdAt,
  };
}
