/**
 * Shared API contract types — mirror of docs/api-contract.md (v1.0) and
 * backend/app/schemas/debate.py. Do not add fields the backend does not return.
 */

export type AgentRole = 'optimist' | 'critic' | 'scientist' | 'economist' | 'strategist';

export type Stance = 'support' | 'oppose' | 'neutral' | 'mixed';

export type DebateKind =
  | 'opening'
  | 'challenge'
  | 'rebuttal'
  | 'synthesis'
  | 'closing'
  | 'statement';

/** Request body for POST /api/debate. */
export interface DebateRequest {
  decision: string;
  context: string;
  constraints: string[];
}

/** One council member's independent analysis. */
export interface AgentView {
  name: string;
  role: AgentRole;
  stance: Stance;
  argument: string;
  /** Calibrated confidence between 0 and 1. */
  confidence: number;
  key_points: string[];
}

/** One turn in the debate transcript. */
export interface DebateMessage {
  round: number;
  speaker: string;
  target: string | null;
  message: string;
  kind: DebateKind;
}

/** The council's final recommendation. */
export interface Verdict {
  recommendation: string;
  /** Calibrated confidence between 0 and 1. */
  confidence: number;
  summary: string;
  key_reasons: string[];
  dissent: string | null;
  next_steps: string[];
}

/** Success response for POST /api/debate and GET /api/sessions/{id}. */
export interface DebateResponse {
  session_id: string;
  status: string;
  decision: string;
  agents: AgentView[];
  debate: DebateMessage[];
  verdict: Verdict;
  /** ISO-8601 UTC timestamp. */
  created_at: string;
}

/** Where a session's content came from. Never mixed. */
export type ResponseSource = 'live' | 'demo';

export interface RateLimitInfo {
  limit: number | null;
  remaining: number | null;
}

export interface DebateResultMeta {
  requestId: string | null;
  rateLimit: RateLimitInfo;
}

export interface ApiValidationDetail {
  loc?: Array<string | number>;
  msg?: string;
  type?: string;
}

/** Error envelope returned by every non-2xx backend response. */
export interface ApiErrorEnvelope {
  detail?: string;
  code?: string;
  details?: unknown;
}

/** Frontend-normalised error used by the UI. */
export interface CouncilErrorInfo {
  code: string;
  title: string;
  message: string;
  status?: number;
  requestId?: string;
  retryAfterSeconds?: number;
  details?: ApiValidationDetail[];
  canRetry: boolean;
}

/** Room session phases. */
export type SessionPhase =
  | 'idle'
  | 'assembling'
  | 'preparing'
  | 'replaying'
  | 'verdict'
  | 'error';
