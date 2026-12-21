# Deployment

Current deployed environments and the hand-offs between team members.

## Environments

| Piece | URL | Notes |
| --- | --- | --- |
| Frontend (Vercel) | https://council-of-minds-zeta.vercel.app | Member 2 owns this Vercel project |
| Backend (Render) | https://council-of-minds-api-eaq7.onrender.com | Under the team Render account, deployed from this repo (`render.yaml`) |
| Backend dashboard | https://dashboard.render.com/web/srv-dckf3pavcj2c73b6hq20 | Requires Render account access |
| Legacy backend | https://council-of-minds-api.onrender.com | Still live, but owned by a different Render account we cannot manage |

## Action required: point the deployed frontend at our backend

The deployed Vercel bundle currently calls the **legacy** backend. Verified on
2026-12-21 by inspecting `https://council-of-minds-zeta.vercel.app/assets/index-*.js`:
it contains `https://council-of-minds-api.onrender.com`.

We do not have access to that Vercel project, so the frontend owner (Member 2)
must apply this change:

1. Open https://vercel.com/dashboard and select the `council-of-minds-zeta` project.
2. Go to **Settings -> Environment Variables**.
3. Set (for Production and Preview):
   ```
   VITE_API_BASE_URL=https://council-of-minds-api-eaq7.onrender.com
   ```
4. Go to **Deployments -> Redeploy** (environment changes only apply to a new build).
5. Verify: open the site, submit a decision, and confirm the network request
   goes to `https://council-of-minds-api-eaq7.onrender.com/api/debate`.

## Backend CORS

The backend allows browser requests from the deployed frontend origin through
`CORS_ORIGINS`:

```
CORS_ORIGINS=https://council-of-minds-zeta.vercel.app
```

`render.yaml` carries this value. If the frontend URL changes, update
`CORS_ORIGINS` on the Render service as well, or the browser will block the call
with a CORS error even though the API is healthy.

Verified against the new backend:

- `GET /api/health` -> `200 {"status": "healthy"}`
- `OPTIONS /api/debate` with `Origin: https://council-of-minds-zeta.vercel.app`
  -> `200` with `Access-Control-Allow-Origin: https://council-of-minds-zeta.vercel.app`

## Local development

See [`../backend/README.md`](../backend/README.md) and
[`../frontend/README.md`](../frontend/README.md). For local work the frontend
uses `VITE_API_BASE_URL=http://localhost:8000` and the backend already allows
`http://localhost:5173`.
