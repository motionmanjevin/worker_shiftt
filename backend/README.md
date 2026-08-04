# Worker Shift API (Spring Boot)

Stateless compute API for the Expo app. **Supabase stays the source of truth for auth and database.** This service powers schedule optimization, task verification analysis, performance coaching text, and report formatting.

## Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/health` | Health check (Render) |
| GET | `/api/v1/ping` | Connectivity smoke test |
| POST | `/api/v1/schedule/optimize` | AI schedule recommendations |
| POST | `/api/v1/verification/analyze` | CCTV-style task verification verdict |
| POST | `/api/v1/performance/analyze` | Staff performance analysis (local or OpenAI) |
| POST | `/api/v1/reports/format` | Format admin report text |

## Local run (Docker)

```bash
cd backend
docker build -t workershift-api .
docker run --rm -p 8080:8080 -e OPENAI_API_KEY=sk-... workershift-api
```

Then open http://localhost:8080/api/health

## Deploy on Render

1. Push this repo to GitHub.
2. In [Render](https://dashboard.render.com) → **New** → **Blueprint**, select the repo, or **New Web Service** with:
   - **Root Directory:** `backend`
   - **Runtime:** Docker
   - **Health Check Path:** `/api/health`
3. Optional env: `OPENAI_API_KEY` (keeps the key off the mobile client).
4. After deploy, copy the service URL (e.g. `https://workershift-api.onrender.com`) into the Expo app:

```env
EXPO_PUBLIC_API_URL=https://workershift-api.onrender.com
```

## Split of responsibilities

| Concern | System |
|---------|--------|
| Login, signup, sessions, profiles | Supabase Auth |
| Shifts, jobs, attendance, RLS CRUD | Supabase Postgres |
| Schedule optimize / verify / AI text / report format | This Spring Boot API |
