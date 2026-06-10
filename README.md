# Logdy

Logdy is a lightweight observability demo built with Next.js, Drizzle, Postgres, and a realtime SSE stream. It ships with a richer dashboard UI, a log ingest API, a logs viewer, an anomaly endpoint, and an AI natural-language to SQL query endpoint.

## What is currently implemented

- Next.js App Router dashboard at `/`
- `POST /api/ingest` for log ingestion
- `GET /api/logs` for recent logs
- `GET /api/logs/stream` for realtime updates with SSE
- `POST /api/query` for AI-assisted log queries
- `GET /api/anomalies` for simple spike detection
- Drizzle schema and migration in `drizzle/migrations/0001_init.sql`
- SDK scaffold in `packages/logdy-next`
- CI workflow that runs typecheck, lint, and build

## Current status

The app builds successfully locally. If `DATABASE_URL` is not set, it falls back to an in-memory demo store so the UI still renders. If `OPENAI_API_KEY` is not set, the query endpoint returns a fallback SQL example and sample rows.

## Run locally

```powershell
npm install
npm run dev
```

Open `http://localhost:3000`.

## Environment variables

Create `.env.local` from `.env.example` and set:

```env
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
OPENAI_API_KEY=sk-...
```

## Validate the app

```powershell
npm run typecheck
npm run lint
npm run build
```

## Quick demo flow

1. Start the app with `npm run dev`.
2. Open the dashboard and watch the live log stream.
3. Post a sample log to `POST /api/ingest`.
4. Use the AI query bar to ask for errors or service-specific logs.

Example ingest request:

```powershell
curl -X POST http://localhost:3000/api/ingest -H "Content-Type: application/json" -d '{"level":"info","message":"Deploy test","service":"api"}'
```

## Main files

- [app/page.tsx](app/page.tsx)
- [app/api/query/route.ts](app/api/query/route.ts)
- [app/api/logs/route.ts](app/api/logs/route.ts)
- [app/api/logs/stream/route.ts](app/api/logs/stream/route.ts)
- [app/api/ingest/route.ts](app/api/ingest/route.ts)
- [app/db/index.ts](app/db/index.ts)
- [app/db/schema.ts](app/db/schema.ts)
- [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)

## How to judge this repo

Look for these outcomes:

- The dashboard renders cleanly and shows a dark, terminal-style observability UI.
- Live mode streams new logs over SSE.
- The query box can translate a natural language question into SQL and return results.
- The app builds locally and the CI workflow covers the core checks.

## What is still left

- Run the migration against a real Postgres database.
- Deploy to Vercel and configure environment variables.
- Publish the `@logdy/next` package.
- Record a demo GIF and add launch assets.
- Create the docs site and community launch assets.
