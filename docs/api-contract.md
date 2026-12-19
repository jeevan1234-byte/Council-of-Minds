# Council of Minds - Shared API Contract

Version: **1.0** (backend, frontend and AI engine must agree on this document).

Base URL (local): `http://localhost:8000`. All application routes live under `/api`.

---

## 1. Health

`GET /api/health`

```json
{ "status": "healthy" }
```

Always `200 OK` when the process is serving requests.

---

## 2. Run a debate

`POST /api/debate`

### Request body

```json
{
  "decision": "Should I launch a startup with ₹50,000?",
  "context": "I am a college student.",
  "constraints": ["Limited budget", "No team yet"]
}
```

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `decision` | string | yes | 5-2000 characters, cannot be blank |
| `context` | string | no | up to 5000 characters, defaults to `""` |
| `constraints` | string[] | no | up to 10 items, each up to 200 characters, defaults to `[]` |

Unknown fields are ignored for forward compatibility.

### Success response - `200 OK`

```json
{
  "session_id": "session-8f14e45fceea",
  "status": "completed",
  "decision": "Should I launch a startup with ₹50,000?",
  "agents": [
    {
      "name": "The Optimist",
      "role": "optimist",
      "stance": "support",
      "argument": "A small budget forces focus and a fast first experiment.",
      "confidence": 0.82,
      "key_points": ["Low downside", "Fast learning"]
    }
  ],
  "debate": [
    {
      "round": 1,
      "speaker": "The Optimist",
      "target": null,
      "message": "There is a real opening here...",
      "kind": "opening"
    },
    {
      "round": 2,
      "speaker": "The Critic",
      "target": "The Optimist",
      "message": "That assumes customers will pay...",
      "kind": "challenge"
    }
  ],
  "verdict": {
    "recommendation": "Run a small, reversible pilot before committing the full budget.",
    "confidence": 0.68,
    "summary": "The upside is real, but the evidence is still thin.",
    "key_reasons": ["Cheap to test", "Budget is the binding constraint"],
    "dissent": "The Optimist would commit sooner.",
    "next_steps": ["Define one measurable hypothesis", "Cap the pilot at 20% of budget"]
  },
  "created_at": "2026-12-19T10:00:00Z"
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `session_id` | string | Server generated, `session-<12 hex chars>` |
| `status` | `"completed"` | Only successful debates are returned |
| `decision` | string | Echo of the validated request |
| `agents` | Agent[] | At least one; the council normally returns all five |
| `debate` | Message[] | May be empty if the engine has no transcript |
| `verdict` | Verdict | Final council recommendation |
| `created_at` | ISO-8601 datetime | UTC, timezone-aware |

Agent:

| Field | Type | Notes |
| --- | --- | --- |
| `name` | string | Display name, e.g. `The Optimist` |
| `role` | enum | `optimist`, `critic`, `scientist`, `economist`, `strategist` |
| `stance` | enum | `support`, `oppose`, `neutral`, `mixed` (default `neutral`) |
| `argument` | string | The agent's position |
| `confidence` | number | `0.0` - `1.0` |
| `key_points` | string[] | Short supporting points |

Debate message:

| Field | Type | Notes |
| --- | --- | --- |
| `round` | integer | `>= 0` |
| `speaker` | string | Agent display name |
| `target` | string or null | Agent being challenged, if any |
| `message` | string | What was said |
| `kind` | enum | `opening`, `challenge`, `rebuttal`, `synthesis`, `closing`, `statement` |

Verdict:

| Field | Type | Notes |
| --- | --- | --- |
| `recommendation` | string | The decision the council recommends |
| `confidence` | number | `0.0` - `1.0` |
| `summary` | string | Why the council landed there |
| `key_reasons` | string[] | Main reasons |
| `dissent` | string or null | Minority view |
| `next_steps` | string[] | Concrete actions |

---

## 3. Retrieve a stored session (optional)

`GET /api/sessions/{session_id}`

- `200 OK` - same `DebateResponse` object as above.
- `404 Not Found` - unknown or malformed id.

With the default in-memory repository sessions live for the process lifetime. With
Supabase configured they survive restarts.

---

## 4. Error envelope

Every non-2xx response uses the same shape:

```json
{
  "detail": "Request validation failed.",
  "code": "validation_error",
  "details": [
    { "loc": ["body", "decision"], "msg": "String should have at least 5 characters", "type": "string_too_short" }
  ]
}
```

| HTTP | `code` | When |
| --- | --- | --- |
| 404 | `session_not_found` | Unknown session id |
| 404 | `not_found` | Unknown route |
| 422 | `validation_error` | Invalid or missing request fields |
| 429 | `rate_limited` | Too many requests from this client; retry after `Retry-After` |
| 502 | `ai_failure` | The AI engine raised an exception |
| 502 | `invalid_ai_response` | The engine returned data that fails the contract |
| 503 | `ai_unavailable` | The engine module/attribute cannot be imported |
| 504 | `ai_timeout` | The engine exceeded `AI_TIMEOUT_SECONDS` |
| 500 | `internal_error` | Unexpected server error |

Every response also includes `X-Request-ID` (a client-supplied id is echoed when
it is safe). Allowed responses include `X-RateLimit-Limit` and
`X-RateLimit-Remaining`; `429` responses include `Retry-After`. The frontend may
read these via CORS (`expose_headers` is configured).

---

## 5. AI engine callable

The backend imports `run_council` from the module named by `AI_ENGINE_MODULE`
(default `app.ai_engine`, Member 1's package under `backend/app/ai_engine/`) and
calls it in a worker thread:

```python
run_council(
    decision: str,
    context: str = "",
    constraints: list[str] | None = None,
) -> dict
```

The engine owns all agent and debate logic. It must return a mapping (or Pydantic
model) with:

```python
{
    "agents": [...],   # required, non-empty
    "debate": [...],   # optional
    "verdict": {...},  # required
}
```

The backend normalises common aliases (`content` for a message, `points` for key
points, string confidences such as `"high"`, percentage confidences, etc.), then
validates the result before it reaches the frontend. The engine must not generate
`session_id`, `status`, `decision` or `created_at` - the backend owns those fields.

---

## 6. CORS

Allowed origins come from `CORS_ORIGINS` (comma-separated). All methods and headers
are allowed for those origins. The frontend must never receive AI or database keys -
they stay on the backend.
