# Architecture

## Overview

```
GitHub Pages (Vite SPA)  ←→  Cloudflare Worker + D1
     shirleyxzhang.com         portfolio-view-counter
```

- **Frontend:** `src/` — React Router app, Ask Shirley UI, Thoughts foyer + visitor papers, Creative rooms, analytics client.
- **Backend:** `workers/portfolio-view-counter/` — auth, Ask Shirley agent runtime, analytics + digest, CMS drafts, thoughts/writing, visitor thoughts moderation, optional Siri bearer API, read-only connectors (default-deny).
- **Content:** mix of static React pages, embedded Ask Shirley knowledge markdown, D1-backed thoughts/writing/CMS/visitor papers.

## Key paths

| Area                          | Location                                                                |
| ----------------------------- | ----------------------------------------------------------------------- |
| Routes                        | `src/App.tsx`                                                           |
| Ask Shirley client            | `src/lib/askShirleyResponder.ts`, `src/hooks/useAskShirleyChat.ts`      |
| Ask Shirley persona/knowledge | `src/ask-shirley/`                                                      |
| Worker entry                  | `workers/portfolio-view-counter/src/index.ts`                           |
| Ask Shirley API               | `workers/portfolio-view-counter/src/routes/askShirley.ts`               |
| Agent runtime                 | `workers/portfolio-view-counter/src/agent/`                             |
| Tools                         | `workers/portfolio-view-counter/src/tools/`                             |
| Connectors (read-only)        | `workers/portfolio-view-counter/src/connectors/`                        |
| Auth                          | `workers/portfolio-view-counter/src/lib/auth.ts`                        |
| Thoughts archive              | `workers/portfolio-view-counter/src/archive/`                           |
| Analytics + digest            | `workers/portfolio-view-counter/src/analytics/`, `src/lib/analytics.ts` |
| SPA build                     | `scripts/build.mjs` (copies `index.vite.html` → temp `index.html`)      |

## Auth model

- Owner session: HttpOnly cookie after `/owner` chat auth or owner auth routes.
- Role resolved server-side from D1 `owner_sessions` — never trust client role claims.
- Cross-origin: `credentials: "include"` + `SameSite=None; Secure` in production.

## Ask Shirley (current)

Pipeline: auth → `runAskShirleyAgent` (intent → keyword site retrieval w/ provenance → owner retrieval if owner → heuristic tools ≤2 → intelligence+voice prompt) → one OpenAI Responses call (model router tier) → persist → response with `requestId` + `sources` (+ owner `debugTrace` when `ASK_SHIRLEY_DEBUG=true`).

See `docs/ask-shirley.md` and ADRs `001`, `002`, `004`, `007`.

## Visitor Thoughts

- Public submit + foyer listing; owner moderation queue (`pending` → `approved` / `rejected`).
- SPA: `/thoughts` foyer, `/thoughts/passing` desk (submit + filters + owner queue).
- Feature note: `docs/features/visitor-thoughts-foyer.md`. ADR: `003`.

## Analytics digest

- Aggregate session signals → optional email digest (`meaningful_sessions` or `every_n_views`) + `site_observations`.
- Feature note: `docs/features/analytics-digest.md`. Migrate: `npm run db:migrate:digest` (root) or Worker script.

## Read-only connectors (MCP-ready)

Owner-private, read-only connectors live under `workers/portfolio-view-counter/src/connectors/`. Each connector is **disabled by default** until listed in Worker env `CONNECTORS_ENABLED`.

- Registry + path traversal guard: `registry.ts`
- Pre-indexed search surface: D1 `connector_documents` (migration `010_connector_documents.sql`)
- Owner HTTP: `GET /api/owner/connectors`, `GET /api/owner/connectors/:name/documents?q=`
- Ask Shirley tool: `search_connector_documents` (owner role + enabled connector)
- Workers **do not** read Mac filesystem or Notes APIs; a future local companion would index allowlisted paths into D1
- Migrate: `npm run db:migrate:connectors`

Device clients: see `workers/portfolio-view-counter/DEVICE_API.md`.

## Deploy

- SPA: `npm run build` → `scripts/build.mjs` (uses `index.vite.html`, restores root Pages `index.html`); publish via `scripts/publish-pages.sh --force-root` / branch as currently used.
- Worker: `cd workers/portfolio-view-counter && npm run deploy` (+ D1 migrations as needed).
- CI `pages.yml` is manual deploy; `ci.yml` validates without deploying.

## Environment

See `.env.example` and Worker wrangler secrets docs in `workers/portfolio-view-counter/README.md`. Never put owner passwords, API tokens, or MCP credentials in `VITE_*`.
