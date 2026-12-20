import type {
  ApiErrorEnvelope,
  ApiValidationDetail,
  CouncilErrorInfo,
  DebateRequest,
  DebateResponse,
  DebateResultMeta,
} from '../types/council';
import { parseDebateResponse, ResponseShapeError } from './parseDebateResponse';

/**
 * Dedicated API service for the Council of Minds backend.
 * Contract: docs/api-contract.md (POST /api/debate, GET /api/health).
 * No AI keys or secrets live here — the backend owns every model call.
 */

const DEFAULT_BASE_URL = 'http://localhost:8000';
const CLIENT_TIMEOUT_MS = 150_000;
const HEALTH_TIMEOUT_MS = 4_000;

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL?.trim() || DEFAULT_BASE_URL
).replace(/\/+$/, '');

const ERROR_TITLES: Record<string, string> = {
  cancelled: 'Request cancelled',
  network_error: 'Cannot reach the council API',
  client_timeout: 'The request timed out',
  rate_limited: 'Too many requests',
  validation_error: 'The request was rejected',
  ai_failure: 'The AI council failed',
  ai_unavailable: 'The AI engine is unavailable',
  ai_timeout: 'The council took too long',
  invalid_ai_response: 'The council returned an invalid response',
  invalid_response: 'Unexpected response from the API',
  internal_error: 'Unexpected server error',
  not_found: 'Endpoint not found',
};

export class CouncilApiError extends Error {
  readonly info: CouncilErrorInfo;

  constructor(info: CouncilErrorInfo) {
    super(info.message);
    this.name = 'CouncilApiError';
    this.info = info;
  }
}

function titleFor(code: string): string {
  return ERROR_TITLES[code] ?? 'Request failed';
}

function makeError(
  partial: Partial<CouncilErrorInfo> & Pick<CouncilErrorInfo, 'code' | 'message'>,
): CouncilApiError {
  return new CouncilApiError({
    title: partial.title ?? titleFor(partial.code),
    canRetry: partial.canRetry ?? partial.code !== 'validation_error',
    ...partial,
  });
}

function createRequestId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID().replace(/-/g, '');
    }
  } catch {
    // fall through to the random id below
  }
  return `web-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function parseNumberHeader(value: string | null): number | null {
  if (value === null) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toValidationDetails(details: unknown): ApiValidationDetail[] | undefined {
  if (!Array.isArray(details)) return undefined;
  const cleaned: ApiValidationDetail[] = [];
  for (const item of details) {
    if (typeof item !== 'object' || item === null) continue;
    const record = item as Record<string, unknown>;
    if (typeof record.msg !== 'string') continue;
    cleaned.push({
      msg: record.msg,
      type: typeof record.type === 'string' ? record.type : undefined,
      loc: Array.isArray(record.loc)
        ? record.loc.filter(
            (part): part is string | number =>
              typeof part === 'string' || typeof part === 'number',
          )
        : undefined,
    });
  }
  return cleaned.length > 0 ? cleaned : undefined;
}

function retryAfterFrom(response: Response, envelope: ApiErrorEnvelope | null): number | undefined {
  const header = parseNumberHeader(response.headers.get('Retry-After'));
  if (header !== null && header > 0) return Math.ceil(header);
  const details = envelope?.details;
  if (details && typeof details === 'object' && !Array.isArray(details)) {
    const value = (details as Record<string, unknown>).retry_after_seconds;
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
      return Math.ceil(value);
    }
  }
  return undefined;
}

function errorFromResponse(
  response: Response,
  envelope: ApiErrorEnvelope | null,
  fallbackRequestId: string,
): CouncilApiError {
  const code = envelope?.code?.trim() || `http_${response.status}`;
  const detail =
    envelope?.detail?.trim() ||
    (response.status === 429
      ? 'Too many requests. Please wait a moment and try again.'
      : `The API responded with status ${response.status}.`);
  return makeError({
    code,
    message: detail,
    status: response.status,
    requestId: response.headers.get('X-Request-ID') ?? fallbackRequestId,
    retryAfterSeconds: retryAfterFrom(response, envelope),
    details: toValidationDetails(envelope?.details),
    canRetry: code !== 'validation_error' && response.status !== 404,
  });
}

export interface RunDebateOptions {
  signal?: AbortSignal;
}

export interface RunDebateResult {
  data: DebateResponse;
  meta: DebateResultMeta;
}

/**
 * POST /api/debate — resolves with the complete, validated debate response.
 * The backend does not stream; callers receive the full transcript at once.
 */
export async function runDebate(
  request: DebateRequest,
  options: RunDebateOptions = {},
): Promise<RunDebateResult> {
  const requestId = createRequestId();
  const controller = new AbortController();
  let timedOut = false;

  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, CLIENT_TIMEOUT_MS);

  const onExternalAbort = () => controller.abort();
  if (options.signal) {
    if (options.signal.aborted) controller.abort();
    else options.signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const cleanup = () => {
    window.clearTimeout(timeoutId);
    options.signal?.removeEventListener('abort', onExternalAbort);
  };

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/debate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Request-ID': requestId,
      },
      body: JSON.stringify({
        decision: request.decision,
        context: request.context,
        constraints: request.constraints,
      }),
      signal: controller.signal,
    });
  } catch (error) {
    cleanup();
    if (options.signal?.aborted) {
      throw makeError({ code: 'cancelled', message: 'The request was cancelled.', canRetry: false });
    }
    if (timedOut) {
      throw makeError({
        code: 'client_timeout',
        message:
          'No response arrived from the council within 150 seconds. The backend may still be busy — try again in a moment.',
        requestId,
      });
    }
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw makeError({ code: 'cancelled', message: 'The request was cancelled.', canRetry: false });
    }
    throw makeError({
      code: 'network_error',
      message: `Could not reach the Council API at ${API_BASE_URL}. Make sure the backend is running and that this origin is allowed by CORS, or run Demo Mode instead.`,
      requestId,
    });
  }

  let rawText = '';
  try {
    rawText = await response.text();
  } catch {
    cleanup();
    if (options.signal?.aborted) {
      throw makeError({ code: 'cancelled', message: 'The request was cancelled.', canRetry: false });
    }
    throw makeError({
      code: 'network_error',
      message: 'The connection dropped while reading the council response.',
      requestId,
    });
  }
  cleanup();

  let parsed: unknown = null;
  let envelope: ApiErrorEnvelope | null = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText) as unknown;
    } catch {
      parsed = null;
    }
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      envelope = parsed as ApiErrorEnvelope;
    }
  }

  if (!response.ok) {
    throw errorFromResponse(response, envelope, requestId);
  }

  if (parsed === null) {
    throw makeError({
      code: 'invalid_response',
      message: 'The API returned a response that was not valid JSON.',
      status: response.status,
      requestId: response.headers.get('X-Request-ID') ?? requestId,
    });
  }

  try {
    const data = parseDebateResponse(parsed);
    return {
      data,
      meta: {
        requestId: response.headers.get('X-Request-ID') ?? requestId,
        rateLimit: {
          limit: parseNumberHeader(response.headers.get('X-RateLimit-Limit')),
          remaining: parseNumberHeader(response.headers.get('X-RateLimit-Remaining')),
        },
      },
    };
  } catch (error) {
    const reason = error instanceof ResponseShapeError ? ` ${error.message}` : '';
    throw makeError({
      code: 'invalid_response',
      message: `The API response did not match the shared contract.${reason}`,
      status: response.status,
      requestId: response.headers.get('X-Request-ID') ?? requestId,
    });
  }
}

/** GET /api/health — lightweight connectivity probe; never throws. */
export async function checkHealth(): Promise<boolean> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);
  try {
    const response = await fetch(`${API_BASE_URL}/api/health`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) return false;
    const payload = (await response.json()) as unknown;
    return (
      typeof payload === 'object' &&
      payload !== null &&
      (payload as Record<string, unknown>).status === 'healthy'
    );
  } catch {
    return false;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export function toCouncilError(error: unknown): CouncilErrorInfo {
  if (error instanceof CouncilApiError) return error.info;
  return {
    code: 'unknown_error',
    title: 'Something went wrong',
    message:
      error instanceof Error && error.message
        ? error.message
        : 'An unexpected error occurred while running the council.',
    canRetry: true,
  };
}
