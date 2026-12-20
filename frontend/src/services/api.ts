import { AGENT_ORDER, AGENTS_META, resolveAgentId } from '../config/agents';
import type {
  AgentAnalysis,
  ApiErrorInfo,
  DebateRequest,
  DebateResponse,
  DebateTurn,
  FinalVerdict,
  ImportantDisagreement,
  NextStep,
  VerdictItem,
} from '../types/council';
import { clampConfidence, normalizePosition, normalizeRelation } from '../utils/format';

const STORAGE_KEY_API_URL = 'council_of_minds_api_base_url';

export class CouncilApiError extends Error {
  public readonly info: ApiErrorInfo;

  constructor(info: ApiErrorInfo) {
    super(info.message);
    this.name = 'CouncilApiError';
    this.info = info;
  }
}

export function getEnvApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_BASE_URL ?? '';
  return raw.trim().replace(/\/+$/, '');
}

export function getConfiguredApiBaseUrl(): string {
  try {
    const override = localStorage.getItem(STORAGE_KEY_API_URL);
    if (override !== null && override.trim() !== '') {
      return override.trim().replace(/\/+$/, '');
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return getEnvApiBaseUrl();
}

export function saveApiBaseUrlOverride(url: string): void {
  try {
    const cleaned = url.trim().replace(/\/+$/, '');
    if (cleaned === '') {
      localStorage.removeItem(STORAGE_KEY_API_URL);
    } else {
      localStorage.setItem(STORAGE_KEY_API_URL, cleaned);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function getDebateEndpoint(): string {
  const base = getConfiguredApiBaseUrl();
  return base ? `${base}/api/debate` : '/api/debate';
}

function getTimeoutMs(): number {
  const parsed = Number(import.meta.env.VITE_API_TIMEOUT_MS ?? 90000);
  return Number.isFinite(parsed) && parsed >= 5000 ? parsed : 90000;
}

function toStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === 'string') return item.trim();
      if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>;
        return String(obj.title ?? obj.text ?? obj.description ?? '').trim();
      }
      return '';
    })
    .filter(Boolean);
}

function toVerdictItems(value: unknown): VerdictItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === 'string') {
        return { title: item.trim(), description: '' } as VerdictItem;
      }
      if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>;
        const title = String(obj.title ?? obj.label ?? obj.point ?? '').trim();
        const description = String(obj.description ?? obj.detail ?? obj.impact ?? '').trim();
        if (!title && !description) return null;
        const severityRaw = String(obj.severity ?? obj.level ?? '').toLowerCase();
        const severity =
          severityRaw === 'high' || severityRaw === 'medium' || severityRaw === 'low'
            ? severityRaw
            : undefined;
        return {
          title: title || description.slice(0, 56),
          description: title ? description : '',
          severity,
          owner_agent: obj.owner_agent ? resolveAgentId(String(obj.owner_agent)) : undefined,
        } as VerdictItem;
      }
      return null;
    })
    .filter((entry): entry is VerdictItem => entry !== null);
}

function toNextSteps(value: unknown): NextStep[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item, idx) => {
      if (typeof item === 'string') {
        return {
          step: idx + 1,
          title: item.trim(),
          detail: '',
        } as NextStep;
      }
      if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>;
        const title = String(obj.title ?? obj.action ?? obj.step_title ?? '').trim();
        const detail = String(obj.detail ?? obj.description ?? obj.rationale ?? '').trim();
        if (!title && !detail) return null;
        const priorityRaw = String(obj.priority ?? '').toLowerCase();
        const priority =
          priorityRaw === 'high' || priorityRaw === 'medium' || priorityRaw === 'low'
            ? priorityRaw
            : undefined;
        return {
          step: typeof obj.step === 'number' ? obj.step : idx + 1,
          title: title || detail,
          detail: title ? detail : '',
          timeframe: obj.timeframe ? String(obj.timeframe) : undefined,
          priority,
        } as NextStep;
      }
      return null;
    })
    .filter((entry): entry is NextStep => entry !== null);
}

function toDisagreements(value: unknown): ImportantDisagreement[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === 'string') {
        return {
          topic: 'Key Council Tension',
          agents: ['optimist', 'critic'],
          summary: item.trim(),
          resolution_note: '',
        } as ImportantDisagreement;
      }
      if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>;
        const rawAgents = Array.isArray(obj.agents)
          ? obj.agents.map((a) => resolveAgentId(String(a)))
          : ['optimist', 'critic'];
        return {
          topic: String(obj.topic ?? obj.title ?? 'Unresolved Tension').trim(),
          agents: rawAgents.length > 0 ? rawAgents : ['optimist', 'critic'],
          summary: String(obj.summary ?? obj.description ?? '').trim(),
          resolution_note: String(obj.resolution_note ?? obj.resolution ?? obj.note ?? '').trim(),
        } as ImportantDisagreement;
      }
      return null;
    })
    .filter((entry): entry is ImportantDisagreement => entry !== null && Boolean(entry.summary || entry.topic));
}

/**
 * Validates and normalizes the backend response from POST /api/debate.
 * Never fabricates missing agent results or fake verdicts.
 */
export function normalizeDebateResponse(raw: unknown, endpoint: string): DebateResponse {
  if (!raw || typeof raw !== 'object') {
    throw new CouncilApiError({
      title: 'Invalid API Response',
      message: 'The backend did not return a JSON object matching the Council response contract.',
      kind: 'invalid_response',
      endpoint,
      details: 'Expected keys: { session_id, status, agents, debate, verdict }',
    });
  }

  const data = raw as Record<string, unknown>;

  if (typeof data.session_id !== 'string' || !data.session_id.trim()) {
    throw new CouncilApiError({
      title: 'Incomplete Response Payload',
      message: 'Backend response is missing required field "session_id".',
      kind: 'invalid_response',
      endpoint,
    });
  }

  if (!Array.isArray(data.agents) || data.agents.length === 0) {
    throw new CouncilApiError({
      title: 'Missing Agent Evaluations',
      message: 'Backend response returned an empty or missing "agents" array.',
      kind: 'invalid_response',
      endpoint,
      details: 'Expected 5 agent evaluations inside response.agents.',
    });
  }

  const agents: AgentAnalysis[] = data.agents.map((entry, idx) => {
    const obj = (entry ?? {}) as Record<string, unknown>;
    const agentId = resolveAgentId(
      String(obj.id ?? obj.agent_id ?? obj.name ?? AGENT_ORDER[idx % AGENT_ORDER.length]),
    );
    const meta = AGENTS_META[agentId];
    return {
      id: agentId,
      name: String(obj.name ?? obj.agent_name ?? meta.name),
      role: String(obj.role ?? obj.archetype ?? meta.archetype),
      personality: String(obj.personality ?? obj.description ?? meta.description),
      position: normalizePosition(obj.position ?? obj.stance ?? obj.vote),
      confidence: clampConfidence(obj.confidence ?? obj.confidence_score, 50),
      main_argument: String(
        obj.main_argument ?? obj.headline ?? obj.summary ?? obj.argument ?? '',
      ).trim(),
      reasoning: String(obj.reasoning ?? obj.analysis ?? obj.rationale ?? '').trim(),
      risks: toStringList(obj.risks),
      opportunities: toStringList(obj.opportunities),
    };
  });

  const rawDebate = Array.isArray(data.debate) ? data.debate : [];
  const debate: DebateTurn[] = rawDebate.map((entry, idx) => {
    const obj = (entry ?? {}) as Record<string, unknown>;
    const agentId = resolveAgentId(String(obj.agent_id ?? obj.speaker ?? obj.agent_name ?? 'strategist'));
    const meta = AGENTS_META[agentId];
    const roundNum = Number(obj.round ?? obj.round_number ?? 1);
    const safeRound = Number.isFinite(roundNum) && roundNum >= 1 ? Math.round(roundNum) : 1;
    const targetAgentRaw = obj.target_agent_id ?? obj.target_agent ?? obj.challenges_agent;
    const targetTurnRaw = obj.target_turn_id ?? obj.reply_to ?? obj.challenges_turn_id;

    return {
      id: String(obj.id ?? obj.turn_id ?? `turn-${idx + 1}`),
      order: typeof obj.order === 'number' ? obj.order : idx + 1,
      round: safeRound,
      round_title: String(
        obj.round_title ??
          (safeRound === 1
            ? 'Opening Positions'
            : safeRound === 2
              ? 'Cross-Examination & Rebuttals'
              : `Round ${safeRound} · Convergence`),
      ),
      agent_id: agentId,
      agent_name: String(obj.agent_name ?? obj.speaker ?? meta.name),
      relation: normalizeRelation(obj.relation ?? obj.agreement ?? obj.type ?? (safeRound === 1 ? 'opening' : 'nuance')),
      target_turn_id: targetTurnRaw ? String(targetTurnRaw) : undefined,
      target_agent_id: targetAgentRaw ? resolveAgentId(String(targetAgentRaw)) : undefined,
      target_excerpt: obj.target_excerpt ? String(obj.target_excerpt) : undefined,
      argument: String(obj.argument ?? obj.message ?? obj.content ?? obj.text ?? '').trim(),
      key_point: obj.key_point ? String(obj.key_point) : undefined,
      shift_note: obj.shift_note ? String(obj.shift_note) : undefined,
    };
  });

  if (!data.verdict || typeof data.verdict !== 'object') {
    throw new CouncilApiError({
      title: 'Missing Final Verdict',
      message: 'Backend response is missing the required "verdict" object.',
      kind: 'invalid_response',
      endpoint,
    });
  }

  const v = data.verdict as Record<string, unknown>;
  const verdict: FinalVerdict = {
    recommendation: String(v.recommendation ?? v.final_recommendation ?? 'Review Council Findings').trim(),
    decision_label: String(v.decision_label ?? v.verdict_label ?? v.status_label ?? 'Council Verdict').trim(),
    overall_confidence: clampConfidence(v.overall_confidence ?? v.confidence, 50),
    summary: String(v.summary ?? v.decision_summary ?? '').trim(),
    rationale: v.rationale ? String(v.rationale).trim() : undefined,
    risks: toVerdictItems(v.risks),
    opportunities: toVerdictItems(v.opportunities),
    next_steps: toNextSteps(v.next_steps ?? v.recommended_next_steps),
    disagreements: toDisagreements(v.disagreements ?? v.important_disagreements),
  };

  const statusRaw = String(data.status ?? 'completed').toLowerCase();
  const status =
    statusRaw === 'processing' || statusRaw === 'failed' || statusRaw === 'demo'
      ? statusRaw
      : 'completed';

  return {
    session_id: data.session_id.trim(),
    status,
    agents,
    debate,
    verdict,
  };
}

export async function runCouncilDebate(
  request: DebateRequest,
  options?: { signal?: AbortSignal },
): Promise<{ response: DebateResponse; elapsedMs: number; endpoint: string }> {
  const endpoint = getDebateEndpoint();
  const timeoutMs = getTimeoutMs();
  const startedAt = performance.now();

  const controller = new AbortController();
  let timedOut = false;

  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const forwardAbort = () => controller.abort();
  if (options?.signal) {
    if (options.signal.aborted) {
      window.clearTimeout(timeoutId);
      throw new CouncilApiError({
        title: 'Session Cancelled',
        message: 'The council request was cancelled before completion.',
        kind: 'aborted',
        endpoint,
      });
    }
    options.signal.addEventListener('abort', forwardAbort, { once: true });
  }

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        decision: request.decision,
        context: request.context,
        constraints: request.constraints,
      }),
      signal: controller.signal,
    });

    const elapsedMs = Math.round(performance.now() - startedAt);

    if (!res.ok) {
      let bodySnippet = '';
      try {
        const text = await res.text();
        bodySnippet = text.slice(0, 320);
      } catch {
        // Ignore read failure
      }
      throw new CouncilApiError({
        title: `Server Returned HTTP ${res.status}`,
        message:
          res.status === 404
            ? 'The /api/debate endpoint was not found on the configured backend.'
            : res.status >= 500
              ? 'The council backend encountered an internal error while synthesizing the debate.'
              : 'The backend rejected the request payload. Check validation rules and retry.',
        kind: 'http',
        statusCode: res.status,
        endpoint,
        details: bodySnippet || res.statusText || undefined,
      });
    }

    let json: unknown;
    try {
      json = await res.json();
    } catch {
      throw new CouncilApiError({
        title: 'Unreadable JSON Response',
        message: 'The endpoint returned a non-JSON payload.',
        kind: 'invalid_response',
        endpoint,
      });
    }

    const normalized = normalizeDebateResponse(json, endpoint);
    return { response: normalized, elapsedMs, endpoint };
  } catch (err) {
    if (err instanceof CouncilApiError) {
      throw err;
    }

    if (err instanceof DOMException && err.name === 'AbortError') {
      if (timedOut) {
        throw new CouncilApiError({
          title: 'Request Timed Out',
          message: `The backend did not complete within ${Math.round(timeoutMs / 1000)} seconds.`,
          kind: 'timeout',
          endpoint,
          details: 'Multi-agent debates may take longer if the LLM provider is under heavy load.',
        });
      }
      throw new CouncilApiError({
        title: 'Session Cancelled',
        message: 'You cancelled the active council request.',
        kind: 'aborted',
        endpoint,
      });
    }

    throw new CouncilApiError({
      title: 'Backend Unreachable',
      message:
        'Could not connect to POST /api/debate. Ensure the backend server is running, CORS allows this origin, or switch to clearly labelled Demo Mode.',
      kind: 'network',
      endpoint,
      details: err instanceof Error ? err.message : String(err),
    });
  } finally {
    window.clearTimeout(timeoutId);
    if (options?.signal) {
      options.signal.removeEventListener('abort', forwardAbort);
    }
  }
}
