# Council of Minds - Backend

FastAPI backend and integration layer for the Council of Minds multi-agent
decision platform. It exposes the HTTP contract consumed by the React frontend,
calls the AI council engine (owned by the AI engineer), validates the result and
optionally persists sessions to Supabase.

## Tech stack

- Python 3.12+
- FastAPI + Uvicorn
- Pydantic v2 + pydantic-settings
- google-genai (Gemini SDK, used by the AI engine)
- pytest + httpx (tests)
- Supabase (optional persistence)

## Layout

```
backend/
├── app/
│   ├── api/                 Routes (/health, /debate, /sessions) and dependencies
│   ├── ai_engine/           Member 1's five-agent council engine (Gemini)
│   ├── core/                Settings, logging, error envelope
│   ├── repositories/        Session storage: in-memory (default) and Supabase
│   ├── schemas/             Request/response models shared with the frontend
│   ├── services/
│   │   ├── council.py       AI engine adapter, normalisation and validation
│   │   └── stub_engine.py    Development-only engine stand-in
│   └── main.py              App factory and ASGI entry point
├── tests/                   API, validation, AI failure, CORS and persistence tests
├── supabase/schema.sql      Optional database schema
├── Dockerfile
├── requirements.txt
└── .env.example
```

## Prerequisites

- Python 3.12 or newer
- (Optional) a Supabase project
- A Gemini API key for the real AI engine (`backend/app/ai_engine/`)

## Local setup

Run these from the repository root:

PowerShell:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements-dev.txt
Copy-Item backend\.env.example backend\.env
cd backend
```

Bash / macOS / Linux:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements-dev.txt
cp backend/.env.example backend/.env
cd backend
```

No API key is needed to start the server: the default `.env.example` points at
the deterministic development stub.

## Run the API

```powershell
uvicorn app.main:app --reload --port 8000
```

- Swagger UI: <http://localhost:8000/docs>
- Health: <http://localhost:8000/api/health>
- OpenAPI schema: <http://localhost:8000/openapi.json>

Quick check:

```powershell
Invoke-RestMethod http://localhost:8000/api/health

$body = @{
  decision    = "Should I launch a startup with ₹50,000?"
  context     = "I am a college student."
  constraints = @("Limited budget")
} | ConvertTo-Json

Invoke-RestMethod -Method Post -Uri http://localhost:8000/api/debate `
  -ContentType "application/json" -Body $body
```

## Configuration

All settings are environment variables (see `.env.example`). Credentials stay on
the backend and are never sent to the browser.

| Variable | Default | Purpose |
| --- | --- | --- |
| `APP_NAME` | `Council of Minds API` | OpenAPI title |
| `APP_VERSION` | `1.0.0` | OpenAPI version |
| `APP_ENV` | `development` | Deployment label |
| `DEBUG` | `false` | Debug flag |
| `API_PREFIX` | `/api` | Prefix for all application routes |
| `LOG_LEVEL` | `INFO` | Python log level |
| `CORS_ORIGINS` | `http://localhost:3000,http://localhost:5173` | Comma-separated allowed frontend origins |
| `CORS_ALLOW_CREDENTIALS` | `false` | Allow cookies/auth headers cross-origin |
| `RATE_LIMIT_ENABLED` | `true` | Enable in-process rate limiting |
| `RATE_LIMIT_REQUESTS` | `60` | Requests per window per IP (general routes) |
| `RATE_LIMIT_DEBATE_REQUESTS` | `10` | Requests per window per IP for `POST /api/debate` |
| `RATE_LIMIT_WINDOW_SECONDS` | `60` | Sliding window length in seconds |
| `AI_ENGINE_MODULE` | `app.ai_engine` | Importable module exposing the engine |
| `AI_ENGINE_ATTR` | `run_council` | Callable name inside that module |
| `AI_TIMEOUT_SECONDS` | `120` | Max time for one council run |
| `GEMINI_API_KEY` | empty | Gemini API key used by the AI engine (backend only) |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Gemini model id used by the engine |
| `GEMINI_TEMPERATURE` | `0.7` | Sampling temperature (`0.0`-`2.0`) |
| `GEMINI_MAX_OUTPUT_TOKENS` | unset | Optional per-response token cap |
| `COUNCIL_LLM_TIMEOUT_SECONDS` | `20` | Per-LLM-call timeout for the engine |
| `COUNCIL_MAX_RETRIES` | `2` | Retries for transient provider errors |
| `COUNCIL_RETRY_BACKOFF_SECONDS` | `1.0` | Base exponential backoff delay |
| `COUNCIL_MAX_CONCURRENCY` | `5` | Parallel LLM calls per debate stage |
| `SUPABASE_URL` | empty | Supabase project URL |
| `SUPABASE_KEY` | empty | Supabase service-role key (backend only) |
| `SUPABASE_TABLE` | `council_sessions` | Table used for sessions |
| `PERSISTENCE_ENABLED` | `true` | Set false to force in-memory storage |

## AI engine integration

The backend imports `run_council` from `AI_ENGINE_MODULE` and calls it in a
worker thread so the event loop stays responsive. Member 1's engine uses Gemini,
so it needs `GEMINI_API_KEY` in the backend environment (get one at
<https://aistudio.google.com/apikey>); the key is never sent to the frontend:

```python
run_council(
    decision: str,
    context: str = "",
    constraints: list[str] | None = None,
) -> dict
```

Expected return value:

```python
{
    "agents": [{"name": "...", "role": "optimist", "argument": "...", "confidence": 0.8}],
    "debate": [{"round": 1, "speaker": "...", "message": "...", "kind": "opening"}],
    "verdict": {"recommendation": "...", "confidence": 0.7, "summary": "..."},
}
```

The adapter accepts common aliases (`content` for a message, `points` for key
points, `"high"` or `80` for confidence, etc.), then validates everything with
Pydantic. Invalid engine output becomes a `502 invalid_ai_response`; an engine
exception becomes `502 ai_failure`; a timeout becomes `504 ai_timeout`; a missing
module/attribute becomes `503 ai_unavailable`.

> **Free-tier tip:** a Gemini free-tier key allows ~15 requests/minute, while
> one council run makes ~16 LLM calls. On `429` quota errors, pace the engine
> with `COUNCIL_MAX_CONCURRENCY=1`, `COUNCIL_MAX_RETRIES=4` and
> `COUNCIL_RETRY_BACKOFF_SECONDS=30` (and keep `AI_TIMEOUT_SECONDS` high).

**Switching from the stub:**

1. The real engine ships in this repository at `backend/app/ai_engine/`
   (see `AGENTS.md`).
2. Set `AI_ENGINE_MODULE=app.ai_engine` in `.env` (the `config.py` default).
3. Set `GEMINI_API_KEY`; optionally tune `GEMINI_MODEL`, `GEMINI_TEMPERATURE`
   and the `COUNCIL_*` variables (see the table above).
4. Restart the server. No other backend change is needed.

`app/services/stub_engine.py` is a deterministic development stand-in, not the
production AI. Use it when no Gemini key is available (set
`AI_ENGINE_MODULE=app.services.stub_engine`); it returns the same contract shape.

## API

The full shared contract lives in [`../docs/api-contract.md`](../docs/api-contract.md).
Summary:

| Method | Path | Result |
| --- | --- | --- |
| `GET` | `/api/health` | `{"status": "healthy"}` |
| `POST` | `/api/debate` | Validated debate response |
| `GET` | `/api/sessions/{id}` | Stored session (404 when unknown) |

Errors always use:

```json
{ "detail": "Human readable message", "code": "machine_code", "details": [] }
```

### Hardening headers

- Every response carries `X-Request-ID`. Send your own `X-Request-ID` and it is
  echoed back (when it only contains letters, digits, `.`, `_`, `-`), which makes
  frontend and backend logs easy to correlate.
- Allowed responses carry `X-RateLimit-Limit` and `X-RateLimit-Remaining`.
- Exceeding a limit returns `429` with code `rate_limited` and a `Retry-After`
  header.

Rate limits are kept in process memory: with multiple workers each process
enforces its own counter. That is intentional for the MVP; a shared store such
as Redis would be the next step.

## Frontend integration

- Add the frontend origin(s) to `CORS_ORIGINS`.
- Send `POST /api/debate` with a JSON body.
- Treat non-2xx responses as `{ detail, code, details? }` and surface `detail`.
- Never put Supabase or AI keys in the React app: all calls go through this API.

## Persistence (optional)

The MVP works without a database: sessions are kept in memory for the process
lifetime. To persist them:

1. Create the table with [`supabase/schema.sql`](supabase/schema.sql).
2. `pip install -r requirements-supabase.txt`
3. Set `SUPABASE_URL` and `SUPABASE_KEY` in `.env`.
4. Restart the API.

If Supabase is misconfigured or unreachable, the backend logs a warning and
falls back to memory instead of failing requests. A completed debate is never
lost because persistence failed.

## Tests

```powershell
# with the virtualenv active, from backend/
python -m pytest

# or from the repository root
.\.venv\Scripts\python.exe -m pytest backend
```

The suite covers the health endpoint, the happy path, engine argument passing,
output normalisation, invalid and missing fields, malformed JSON, engine
exceptions, invalid engine output, timeouts, unavailable engines, CORS, session
retrieval and persistence failures. The AI engine is mocked, so tests run
offline and fast.

## Deployment

### Docker

```powershell
docker build -t council-api .
docker run --rm -p 8000:8000 --env-file .env council-api
```

### Render

A [`render.yaml`](../render.yaml) blueprint is included at the repository root:

1. Push the repository to GitHub.
2. In Render: **New → Blueprint**, select the repository.
3. Set `GEMINI_API_KEY`, `SUPABASE_URL`, `SUPABASE_KEY` and `CORS_ORIGINS` in the dashboard.
4. Deploy. The health check is `/api/health`.

If Member 1's engine is a separate package, add it to `requirements.txt` or copy
it inside `backend/` so it is present in the deployed image.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `503 ai_unavailable` | Set `AI_ENGINE_MODULE`/`AI_ENGINE_ATTR` to an importable engine, or use the stub |
| `504 ai_timeout` | Raise `AI_TIMEOUT_SECONDS` or make the engine faster |
| Browser CORS error | Add the exact frontend origin to `CORS_ORIGINS` and restart |
| `502 invalid_ai_response` | Check the engine output against the contract in `docs/api-contract.md` |
| Session disappears after restart | Expected with in-memory storage; configure Supabase |
