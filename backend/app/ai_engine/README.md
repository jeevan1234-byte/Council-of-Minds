# Council of Minds - AI Intelligence Engine

Owner: **Member 1 / AI Intelligence Engineer** (`backend/app/ai_engine/`).

This package implements the five specialised council agents, their independent
reasoning, the three-stage debate and the final structured verdict using
Google's official `google-genai` Python SDK. It is self-contained and follows
`docs/api-contract.md` v1.0.

## Public callable

```python
from app.ai_engine import run_council

payload = run_council(
    decision="Should I launch a startup with ₹50,000?",
    context="I am a college student.",
    constraints=["Limited budget"],
)
# {"agents": [...], "debate": [...], "verdict": {...}}
```

- Synchronous; safe to call from the backend worker thread.
- Returns only `agents`, `debate` and `verdict`. The backend owns and adds
  `session_id`, `status`, `decision` and `created_at`.
- Never returns canned/mock data. Missing configuration, provider failures and
  invalid model output raise typed exceptions instead.

## Pipeline

1. **Independent analysis** (`debate/orchestrator.py`): all five agents analyse
   the brief in parallel (bounded by `COUNCIL_MAX_CONCURRENCY`) without seeing
   each other's output. Each uses a distinct system prompt and returns validated
   `stance`, `argument`, `confidence` and `key_points`.
2. **Challenges** (`debate/orchestrator.py`): each agent sees all positions and
   directs one targeted `challenge` at another council member.
3. **Rebuttals**: every challenged agent addresses all incoming challenges in a
   round-3 `rebuttal`.
4. **Verdict** (`verdict/synthesizer.py`): a neutral synthesizer prompt weighs
   the brief, all analyses and the transcript to produce the validated final
   `verdict` (`recommendation`, `confidence`, `summary`, `key_reasons`,
   `dissent`, `next_steps`).

Opening turns (round 1) in the transcript are the validated independent
arguments; every model response is schema-validated with Pydantic and gets one
corrective repair attempt. Prompt rules explicitly forbid inventing statistics,
sources or facts.

## Agents

| File | Agent | Lens |
| --- | --- | --- |
| `agents/optimist.py` | The Optimist | Upside, feasibility, asymmetric/reversible first steps |
| `agents/critic.py` | The Critic | Falsifying assumptions, failure modes, hidden costs |
| `agents/scientist.py` | The Scientist | Evidence quality, testability, measurement |
| `agents/economist.py` | The Economist | Costs, incentives, opportunity cost, risk of ruin |
| `agents/strategist.py` | The Strategist | Optionality, sequencing, second-order effects |

## Environment variables

All configuration is environment-driven (`config.py`); no key is committed or
exposed to the frontend.

| Variable | Default | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | none (required) | Gemini API key (backend only) |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Gemini model id |
| `GEMINI_TEMPERATURE` | `0.7` | Sampling temperature, `0.0`-`2.0` |
| `GEMINI_MAX_OUTPUT_TOKENS` | unset | Optional per-response token cap |
| `COUNCIL_LLM_TIMEOUT_SECONDS` | `20` | Per-request provider timeout (> 0) |
| `COUNCIL_MAX_RETRIES` | `2` | Retries for transient errors (408/429/5xx, timeouts, connections) |
| `COUNCIL_RETRY_BACKOFF_SECONDS` | `1.0` | Base exponential backoff delay (seconds) |
| `COUNCIL_MAX_CONCURRENCY` | `5` | Parallel calls within each debate stage |

These should stay consistent with the backend's `AI_TIMEOUT_SECONDS` (default
120s for the whole council run). Each council run takes four sequential LLM
stages (analysis, challenges, rebuttals, verdict), each stage parallelised up
to `COUNCIL_MAX_CONCURRENCY`.

## Error handling

- Missing `GEMINI_API_KEY` or missing `google-genai` package ->
  `EngineConfigurationError` (reported at runtime; backend maps engine
  exceptions to `502 ai_failure`).
- Non-retryable provider errors -> `LLMError`; exhausted transport timeouts ->
  `LLMTimeoutError`; retryable failures (429/5xx/network/timeouts) are retried
  with exponential backoff.
- Empty/blocked/unparseable JSON -> `LLMResponseError`, which triggers the
  single schema-repair retry; persistent invalid output ->
  `ResponseValidationError`.
- API keys are redacted from error messages and never logged.

## Tests

Offline unit tests use a fake LLM client (`tests/fakes.py`) and fake SDK clients.

```powershell
# from the repository root (with the backend virtualenv active)
.\.venv\Scripts\python.exe -m pytest backend\app\ai_engine\tests -q

# or from backend/
..\.venv\Scripts\python.exe -m pytest app\ai_engine\tests -q
```

## Integration checklist for Member 3 (shared files, not modified here)

1. Add `google-genai` to `backend/requirements.txt` (the engine imports it).
2. Point the backend at this package: set `AI_ENGINE_MODULE=app.ai_engine`
   (or `app.ai_engine.engine`) in `.env` / `.env.example` / `render.yaml` —
   `config.py` currently defaults to the module name `council_engine`, and
   `.env.example` points at `app.services.stub_engine`. If the name
   `council_engine` must be preserved, add a thin top-level re-export module
   `backend/council_engine.py` that does `from app.ai_engine import run_council`.
3. Add `GEMINI_API_KEY` (secret, dashboard only) and optionally `GEMINI_MODEL`,
   `COUNCIL_*` variables to the deployment environment. Never commit real keys.
