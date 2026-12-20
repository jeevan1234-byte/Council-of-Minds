# Council of Minds — Frontend

Futuristic multi-agent decision intelligence web interface built with **React**, **Vite**, **TypeScript**, and **Tailwind CSS**.

Five specialized AI personalities — **The Optimist**, **The Critic**, **The Scientist**, **The Economist**, and **The Strategist** — analyze a decision, challenge each other across an interactive debate timeline, and synthesize a structured final verdict.

---

## Quick Start

### Prerequisites

- **Node.js 18+** (LTS recommended)
- **npm 9+**

### Installation & Development

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`.

### Production Build & Type Check

```bash
npm run typecheck
npm run build
npm run preview
```

---

## Environment Configuration

Configure behavior in `frontend/.env` (see [`.env.example`](./.env.example)):

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `""` | Backend origin (e.g. `http://localhost:8000`). Leave empty in dev to use Vite's `/api` proxy. |
| `VITE_DEV_PROXY_TARGET` | `http://localhost:8000` | Target backend proxied by Vite dev server for `/api/*`. |
| `VITE_API_TIMEOUT_MS` | `90000` | Timeout in milliseconds for `POST /api/debate`. |
| `VITE_DEFAULT_DEMO_MODE` | `false` | Set `true` to default the UI toggle to clearly labelled Demo Mode. |

You can also inspect or override the API base URL at runtime via the **Settings (sliders icon)** button in the top navbar.

---

## Demo Mode vs Live API

- **Live API Mode (`POST /api/debate`)**: Sends real decision payloads to your backend, displays an honest preparation-only assembly screen while waiting, and surfaces actionable error/retry UI if the backend fails or returns malformed data. Never fabricates live AI results.
- **Demo Mode**: Clearly labelled everywhere with an amber banner, tab badge, and verdict pill (`Simulated Demo Verdict`). Includes three curated sample scenarios:
  1. *Should I launch a startup with ₹50,000?*
  2. *Should we migrate our monolith to microservices before our next 3x traffic push?*
  3. *Should I leave my stable senior engineering job to join a 12-person seed-stage AI startup?*

---

## Backend API Contract (`POST /api/debate`)

### Request

```json
{
  "decision": "Should I launch a startup with ₹50,000?",
  "context": "Final-year CS student with 10-12 hrs/week...",
  "constraints": ["Total capital: ₹50,000", "No debt"]
}
```

### Expected Response

```json
{
  "session_id": "sess_abc123",
  "status": "completed",
  "agents": [
    {
      "id": "optimist",
      "name": "The Optimist",
      "role": "Upside Architect",
      "personality": "Focuses on compounding skill equity and upside.",
      "position": "Support",
      "confidence": 84,
      "main_argument": "Capped downside with uncapped learning and revenue upside.",
      "reasoning": "Detailed reasoning trace...",
      "risks": ["Scope creep"],
      "opportunities": ["Direct customer distribution"]
    }
  ],
  "debate": [
    {
      "id": "t1",
      "order": 1,
      "round": 1,
      "round_title": "Opening Positions",
      "agent_id": "optimist",
      "agent_name": "The Optimist",
      "relation": "opening",
      "argument": "Full spoken argument...",
      "key_point": "Concise takeaway",
      "target_turn_id": "optional_prev_turn_id",
      "target_agent_id": "optional_critic",
      "target_excerpt": "Short phrase referenced",
      "shift_note": "Optional nuance shift note"
    }
  ],
  "verdict": {
    "recommendation": "Launch as a gated micro-venture...",
    "decision_label": "Proceed Conditionally",
    "overall_confidence": 78,
    "summary": "Executive synthesis summary...",
    "rationale": "Optional rationale note",
    "risks": [{ "title": "Overhead", "description": "...", "severity": "high", "owner_agent": "economist" }],
    "opportunities": [{ "title": "Low burn", "description": "...", "severity": "high", "owner_agent": "optimist" }],
    "next_steps": [{ "step": 1, "title": "Lock tranches", "detail": "...", "timeframe": "Day 1", "priority": "high" }],
    "disagreements": [
      {
        "topic": "Part-time bandwidth realism",
        "agents": ["optimist", "critic"],
        "summary": "...",
        "resolution_note": "..."
      }
    ]
  }
}
```

### Normalization Notes

`src/services/api.ts` safely normalizes common backend aliases while validating required top-level fields:
- `confidence` / `overall_confidence`: accepts `0–1` floats **or** `0–100` percentages.
- `position`: accepts variants like `support`/`for`/`proceed`, `oppose`/`against`, `neutral`.
- `relation`: accepts `opening`, `agree`, `disagree`, `challenge`, `build_on`, `nuance`.
- `verdict.risks`, `verdict.opportunities`, `verdict.next_steps`, and `verdict.disagreements` accept either plain strings or structured objects.

---

## Project Structure

```text
frontend/
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
├── vite.config.ts
├── .env.example
└── src/
    ├── App.tsx                       # Hash routing, Live/Demo session controller
    ├── index.css                     # Obsidian dark theme tokens & utilities
    ├── types/council.ts              # Dedicated TypeScript API & UI contracts
    ├── config/agents.ts              # Five agent identities, colors, lenses
    ├── data/demoSessions.ts          # Clearly labelled curated demo datasets
    ├── services/api.ts               # POST /api/debate client, timeout, normalizer
    ├── utils/format.ts               # Confidence, stance stats, export helpers
    ├── components/
    │   ├── charts/                   # ConsensusBar, ConfidenceComparison, RadarChart
    │   ├── common/                   # BrandMark, AgentAvatar, PositionBadge, ConfidenceRing
    │   └── layout/                   # Navbar, DemoBanner, SessionTabs, ApiSettingsModal, Footer
    └── pages/
        ├── LandingPage.tsx           # Hero, 5 agent profiles, 4-stage explainer
        ├── SubmitDecisionPage.tsx    # Validated form, constraints chips, payload preview
        ├── LoadingAssemblyPage.tsx   # Honest assembly animation + error/retry panel
        ├── CouncilDashboardPage.tsx  # 5 agent cards with position filters & traces
        ├── DebateRoomPage.tsx        # Interactive timeline, playback, cross-exam jump links
        └── VerdictDashboardPage.tsx  # Verdict, confidence gauge, charts, roadmap, export
```
