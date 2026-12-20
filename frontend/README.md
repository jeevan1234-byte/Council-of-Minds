# Council of Minds — Frontend

A five-agent AI debate experience built with **React 19 + Vite 8 + TypeScript + Tailwind CSS v4 + Framer Motion + Lucide**. Bring one hard decision; an Optimist, a Critic, a Scientist, an Economist and a Strategist analyse it independently, challenge each other and return a single reasoned verdict.

This folder is the standalone frontend. It talks to the FastAPI backend in `../backend` through `POST /api/debate` and `GET /api/health`, and also includes a fully separated **Demo Mode** that runs entirely in the browser.

---

## Quick start

Requirements: Node.js ≥ 20.19 (developed on Node 24.19) and npm.

```bash
cd frontend
npm install
cp .env.example .env.local      # optional — defaults already point at http://localhost:8000
npm run dev                     # http://localhost:5173
```

| Script | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server on **port 5173** (`strictPort`, no fallback port) |
| `npm run build` | `tsc --noEmit` then production build to `dist/` |
| `npm run preview` | Serve the production build on port 4173 |
| `npm run typecheck` | TypeScript check only |

### Environment variables

| Variable | Default | Notes |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:8000` | Origin of the Council of Minds API. Set in `.env.local`. |

No API keys belong in this folder. AI provider keys, Supabase credentials and every other secret live on the backend only. `VITE_*` variables are inlined into the browser bundle and are public by design.

### CORS / ports

The backend's `CORS_ORIGINS` allow-list defaults to `http://localhost:3000,http://localhost:5173`, so the dev server is pinned to **5173**. If you serve the production build with `npm run preview` (port 4173) or host it on another origin, add that origin to the backend's `CORS_ORIGINS` — otherwise the browser blocks live requests and the UI shows a network error with a one-click switch to Demo Mode.

---

## Routes

Hash-based routing (no router dependency):

| URL | View |
| --- | --- |
| `#/` (or no hash) | Landing page |
| `#/council` | Debate Room (live mode by default) |
| `#/council?demo=1` | Debate Room with Demo Mode switched on |
| `#/council?demo=1&autostart=1` | Opened by "Watch Demo" CTAs: enables Demo Mode, starts the simulated council immediately, then cleans the URL to `#/council?demo=1` |
| `#the-council`, `#process`, `#demo` | In-page anchors on the landing page (ignored by the router) |

---

## Live Mode vs Demo Mode

### Live Mode (default)

- Validates the brief client-side first (decision 5–2,000 chars, context ≤ 5,000 chars, up to 10 constraints of ≤ 200 chars each), then sends `POST /api/debate` with `{ decision, context, constraints }`.
- The backend is **non-streaming**. It computes all five agents and every debate round in one request and returns the complete result at once (~16 s in local testing).
- While the request is in flight the UI shows the **"ASSEMBLING THE COUNCIL"** stage. It is deliberately honest: step 1 ("Initialising Council") completes on dispatch, step 2 ("Agents Analysing Decision") stays active with *"awaiting backend response — non-streaming"*, and later stages are marked queued. No agent output is invented or shown early.
- When the response arrives, stages 3–5 ("Independent Opinions Prepared", "Council Debate Completed", "Preparing Final Verdict") unlock from the real returned counts, then the arena and transcript **replay** the returned debate sequentially — a replay, not live streaming. Each turn is highlighted in the arena; speaker → target connectors are drawn from the returned `speaker`/`target` fields.
- Playback speed cycles `1× → 1.5× → 2×`; "Skip to verdict" reveals everything immediately.
- The final verdict dashboard, stance distribution, agent confidence, session record and rate-limit info are rendered **only** from the real response.

### Demo Mode

- Runs without any backend or network call. `src/data/demoCouncil.ts` contains a scripted sample council for the question *"Should I launch a startup with ₹50,000?"* — five agents, 15 turns (openings, challenges, rebuttals) and a full verdict with dissent.
- Clearly labelled everywhere: the amber "Demo · Simulated" pills, the config-panel callout, the arena "DEMO REPLAY" badge, the verdict "Demo · Simulated verdict" badge and the session record.
- The scripted brief replaces the form while Demo Mode is on; toggling it off restores your typed draft untouched.
- Demo assembly steps advance on timers and are annotated "(simulated)"; nothing in Demo Mode ever claims to be a live backend response.
- Sample and real data are never mixed: each session has a single `source` (`live` | `demo`) and switching modes cancels any active run and resets the room.

---

## Behaviour & states

- **Request lifecycle:** `idle → assembling → preparing → replaying → verdict`, plus `error`.
- **Cancel:** "Cancel Request" (during assembly) / "Cancel Session" (during replay) aborts the fetch via `AbortController` and stale run results are ignored by a run-id guard. In live mode cancelling aborts the HTTP request, but the backend may still finish computing server-side.
- **Errors:** typed error panel with title, message, error code, HTTP status, request ID and validation details. Rate limits (`429`) honour `Retry-After` / `details.retry_after_seconds` with a live cooldown countdown that disables Retry until it elapses. Actions: Retry Request, Switch to Demo Mode, Edit Brief. Retry re-validates the brief first in live mode.
- **Backend health:** live status check on load (`GET /api/health`) with a "Re-check" button; the room works regardless of health status (failure simply surfaces as a network error on submit).
- **New Session:** resets state, errors, demo mode, draft fields and hash, scrolls to top and focuses the decision field.
- **Loading / empty / error states** exist for the arena, transcript, error panel and verdict sections.
- **Reduced motion:** `prefers-reduced-motion` disables non-essential animation and switches scrolls to instant.

### Responsive layout

| Width | Room layout |
| --- | --- |
| < 1024 px (mobile/tablet) | Single column: brief → arena → transcript → verdict; vertical page scroll |
| 1024–1279 px (small laptop) | Two columns (`config │ arena + transcript stacked`); verdict spans full width |
| ≥ 1280 px (desktop) | Three columns (`config │ arena │ transcript`); sticky config, sticky arena & transcript at viewport height; verdict spans below |
| ≥ 1600 px (wide) | Wider arena/transcript columns, capped at 1600 px total |

The arena uses CSS container queries: a 6-seat layout (2 top / core / 3 bottom) when wide, a compact 2-column layout for medium widths and a single-column stack on phones. Verified with zero horizontal overflow and zero card clipping at 375, 768, 1024, 1100, 1180, 1280, 1440 and 1600 px.

---

## API contract (as consumed)

`POST {VITE_API_BASE_URL}/api/debate`

```jsonc
// Request
{
  "decision": "string, 5–2000 chars",
  "context": "string, 0–5000 chars",
  "constraints": ["up to 10 strings, each ≤ 200 chars"]
}

// Response 200
{
  "session_id": "string",
  "status": "completed",
  "decision": "string",
  "agents": [
    {
      "name": "string",
      "role": "optimist | critic | scientist | economist | strategist",
      "stance": "support | oppose | neutral | mixed",
      "argument": "string",
      "confidence": 0.0,          // 0..1
      "key_points": ["string"]
    }
  ],
  "debate": [
    {
      "round": 1,
      "speaker": "string",
      "target": "string | null",
      "message": "string",
      "kind": "opening | challenge | rebuttal | synthesis | closing | statement"
    }
  ],
  "verdict": {
    "recommendation": "string",
    "confidence": 0.0,
    "summary": "string",
    "key_reasons": ["string"],
    "dissent": "string | null",
    "next_steps": ["string"]
  },
  "created_at": "ISO timestamp"
}
```

- Error envelope: `{ detail, code, details? }`; headers `X-Request-ID`, `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `Retry-After` (on `429`).
- Every response is validated at runtime (`src/services/parseDebateResponse.ts`); malformed payloads surface as `invalid_response` errors instead of crashing the UI.
- Client timeout is 150 s, built on `AbortController` and combined with the caller's cancel signal. Rate limits are 10 `/api/debate` requests/min and 60 general requests/min per IP; the remaining debate quota is shown in the config panel and session record.
- Contract reference: `../docs/api-contract.md`.

---

## Project structure

```
frontend/
├── index.html
├── vite.config.ts
├── tsconfig.json
├── .env.example
├── public/favicon.svg
└── src/
    ├── main.tsx                 # Fonts + global CSS + mount
    ├── App.tsx                  # Hash-route switch (landing / room)
    ├── index.css                # Tailwind v4 theme, tokens, components, keyframes, containers
    ├── types/council.ts         # Contract + UI types
    ├── config/agents.ts         # Role/stance/kind metadata (colors, labels, ordering)
    ├── lib/
    │   ├── council.ts           # Formatting, identity resolution, confidence bands
    │   └── validation.ts        # Request limits + validation
    ├── data/demoCouncil.ts      # Scripted Demo Mode brief & sample response
    ├── services/
    │   ├── councilApi.ts        # fetch wrapper, timeouts, error normalisation
    │   └── parseDebateResponse.ts
    ├── hooks/
    │   ├── useCouncilSession.ts # State machine: assembling → preparing → replaying → verdict / error
    │   ├── useBackendHealth.ts
    │   ├── useElapsed.ts        # useElapsedSeconds, usePrefersReducedMotion, useCountdown
    │   └── useHashRoute.ts
    ├── pages/LandingPage.tsx
    └── components/
        ├── ui/                  # Logo, AgentAvatar (5 custom SVG personas), ConfidenceBar/Ring
        ├── landing/             # Navbar, Hero, HeroCouncil, ValueSection, AgentShowcase,
        │                        # SectionHeading, ProcessSection, DemoSection, CtaBand/Footer
        └── room/                # RoomHeader, ConfigPanel, AssemblyStage, CouncilArena,
                                 # AgentCard, ConnectorLayer, RoundDivider, DebateTranscript,
                                 # TranscriptMessage, VerdictDashboard, ErrorPanel, DebateRoom
```

Dependencies are intentionally minimal: React, Vite, TypeScript, Tailwind CSS (+ Vite plugin), Framer Motion, Lucide icons and self-hosted variable fonts via Fontsource. No router, state library, form library or UI kit.

---

## Accessibility notes

- Skip links on both pages, semantic landmarks, one `h1` per view, labelled form fields with live character counters, `aria-invalid` + `aria-describedby` on validation errors.
- Demo toggle is a `role="switch"` with `aria-checked`; replay controls and icon-only buttons have text or `aria-label`s; transcript is a labelled `role="log"` with a screen-reader status line.
- Status/error regions use `role="status"` / `role="alert"`; the "Convene" button is disabled in-flight so duplicate submissions cannot be triggered.
- Focus moves to the decision field after validation errors and on New Session.

---

## Build & known limitations

- `npm run build` passes type-check and produces `dist/` (JS ≈ 519 kB / 160 kB gzip, CSS ≈ 94 kB / 19 kB gzip). Vite prints a chunk-size advisory (over 500 kB) because Framer Motion and Lucide are bundled together; the app is a single route-level bundle today and could be code-split, but this is only an advisory.
- **No live token streaming.** This is a property of the deployed backend contract, not a frontend omission. The UI assembles first, then replays the completed transcript.
- **No persistence.** Sessions live in memory only; a page refresh clears a completed debate and any typed brief. Session IDs are shown so they can be correlated with backend logs.
- **Demo content is scripted**, not computed — it is labelled as simulated everywhere by design.
- **Preview origin** (`http://localhost:4173`) is not in the backend's default CORS allow-list; configure `CORS_ORIGINS` on the backend or use the dev server on 5173.
- Rate limit state is per backend window/IP and informational in the UI.
