export type AgentId =
  | 'optimist'
  | 'critic'
  | 'scientist'
  | 'economist'
  | 'strategist';

export type AgentPosition = 'Support' | 'Oppose' | 'Neutral';

export type DebateRelation =
  | 'opening'
  | 'agree'
  | 'disagree'
  | 'challenge'
  | 'build_on'
  | 'nuance';

export type SessionStatus = 'completed' | 'processing' | 'failed' | 'demo';

export type AppRoute =
  | 'home'
  | 'submit'
  | 'loading'
  | 'council'
  | 'debate'
  | 'verdict';

export type DataSourceMode = 'live' | 'demo';

/** Request payload sent to POST /api/debate */
export interface DebateRequest {
  decision: string;
  context: string;
  constraints: string[];
}

/** Individual agent evaluation returned in response.agents */
export interface AgentAnalysis {
  id: AgentId;
  name: string;
  role: string;
  personality: string;
  position: AgentPosition;
  /** Confidence normalized to integer percentage 0..100 */
  confidence: number;
  main_argument: string;
  reasoning: string;
  risks: string[];
  opportunities: string[];
}

/** A single utterance inside response.debate */
export interface DebateTurn {
  id: string;
  order: number;
  round: number;
  round_title: string;
  agent_id: AgentId;
  agent_name: string;
  relation: DebateRelation;
  /** Optional turn ID this statement references or challenges */
  target_turn_id?: string;
  /** Optional agent ID being challenged or agreed with */
  target_agent_id?: AgentId;
  /** Short excerpt of the previous argument being addressed */
  target_excerpt?: string;
  argument: string;
  key_point?: string;
  /** Optional stance shift or concession note */
  shift_note?: string;
}

export interface VerdictItem {
  title: string;
  description: string;
  severity?: 'low' | 'medium' | 'high';
  owner_agent?: AgentId;
}

export interface NextStep {
  step: number;
  title: string;
  detail: string;
  timeframe?: string;
  priority?: 'high' | 'medium' | 'low';
}

export interface ImportantDisagreement {
  topic: string;
  agents: [AgentId, AgentId] | AgentId[];
  summary: string;
  resolution_note: string;
}

/** Final synthesized judgment returned in response.verdict */
export interface FinalVerdict {
  recommendation: string;
  decision_label: string;
  /** Overall confidence normalized to integer percentage 0..100 */
  overall_confidence: number;
  summary: string;
  rationale?: string;
  risks: VerdictItem[];
  opportunities: VerdictItem[];
  next_steps: NextStep[];
  disagreements: ImportantDisagreement[];
}

/** Canonical response contract from POST /api/debate */
export interface DebateResponse {
  session_id: string;
  status: SessionStatus;
  agents: AgentAnalysis[];
  debate: DebateTurn[];
  verdict: FinalVerdict;
}

/** Full client session wrapper tracking source mode and original prompt */
export interface CouncilSession {
  request: DebateRequest;
  response: DebateResponse;
  source: DataSourceMode;
  createdAt: string;
  demoScenarioId?: string;
  isCustomDemoFallback?: boolean;
  elapsedMs?: number;
}

export interface DemoScenario {
  id: string;
  title: string;
  category: string;
  shortLabel: string;
  request: DebateRequest;
  response: DebateResponse;
}

export interface ApiErrorInfo {
  title: string;
  message: string;
  kind: 'network' | 'timeout' | 'http' | 'invalid_response' | 'aborted';
  statusCode?: number;
  endpoint: string;
  details?: string;
}
