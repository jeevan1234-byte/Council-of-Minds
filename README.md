# Council of Minds

Council of Minds is a multi-agent decision platform. A user submits a decision and five
specialised agents - **Optimist**, **Critic**, **Scientist**, **Economist** and **Strategist** -
analyse it, debate each other and produce a final verdict.

This repository currently contains the **backend and integration** deliverable:

- A FastAPI service exposing `GET /api/health` and `POST /api/debate`.
- Strict Pydantic request/response contracts shared with the frontend.
- An integration adapter for the AI engine (`run_council(...)`, owned by the AI engineer).
- Optional Supabase persistence that never blocks the MVP.
- A pytest suite, Docker image and Render deployment blueprint.

## Repository layout

```
.
├── backend/                  FastAPI application, tests and deployment config
│   ├── app/
│   │   ├── api/              HTTP routes and dependencies
│   │   ├── core/             Configuration, logging and error handling
│   │   ├── repositories/     Session persistence (memory / Supabase)
│   │   ├── schemas/          Shared request and response models
│   │   └── services/         Council integration service + dev stub engine
│   ├── tests/                API, validation, AI failure and CORS tests
│   └── supabase/schema.sql    Optional persistence schema
└── docs/api-contract.md      Contract agreed with the frontend and AI engineer
```

## Quick start

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements-dev.txt
Copy-Item backend\.env.example backend\.env
cd backend
uvicorn app.main:app --reload
```

Open <http://localhost:8000/docs> for the interactive API documentation.

> The checked-in `.env.example` points at a deterministic **development stub** engine so
> the whole flow works before the real AI engine is installed. Switch `AI_ENGINE_MODULE`
> to `app.ai_engine` (Member 1's package under `backend/app/ai_engine/`) once the real
> AI engine is available.

## API contract

The shared contract - request fields, response shape, error codes and the AI engine
callable - is documented in [`docs/api-contract.md`](docs/api-contract.md).

## Tests

```powershell
.\.venv\Scripts\python.exe -m pytest backend
```

See [`backend/README.md`](backend/README.md) for configuration, deployment and
Supabase instructions.
