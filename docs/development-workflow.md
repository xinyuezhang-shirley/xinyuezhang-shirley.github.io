# Development workflow

## Setup

```bash
npm ci
cp .env.example .env.local   # set VITE_* endpoints as needed
npm run dev                  # http://localhost:8080
```

Worker (separate):

```bash
cd workers/portfolio-view-counter
npm ci
npm run dev
```

## Day-to-day

```bash
npm run fix      # format + eslint --fix
npm run check    # verify health (no mutate)
npm run build    # SPA via scripts/build.mjs (index.vite.html)
```

D1 migrations (Worker), convenience wrappers from root:

```bash
npm run db:migrate:visitor:local
npm run db:migrate:digest:local
npm run db:migrate:connectors:local
```

## Autonomy (summary)

| Level                | Examples                                                                                      |
| -------------------- | --------------------------------------------------------------------------------------------- |
| 1 Do                 | format, lint, obvious bugs, tests for existing behavior                                       |
| 2 Implement + report | decomposition, minor UI, internal helpers                                                     |
| 3 Ask first          | architecture, migrations with consequence, auth/privacy, paid services, large deps, redesigns |

Full detail: `AGENTS.md`.

## Intent capture

Ephemeral → skip. Feature → `docs/features/`. Principle → propose product-principles/ADR. Architecture → ADR. Priority → `PROJECT_STATE.md`.

## Pre-commit

Husky + lint-staged runs format/lint on staged files only. Full `check` is CI / pre-merge.

After a fresh clone, if hooks do not run:

```bash
npx husky
```

(`prepare` attempts this automatically; it is safe if it no-ops.)

## CI

- `ci.yml` — validate on PR/push (lint, typecheck, tests, build, e2e). Does not deploy.
- `pages.yml` — manual Pages deploy.

## Automations philosophy

Good: repo health, Ask Shirley regression watch, error triage, doc drift flags, bounded dependency cleanup.

Bad: autonomous redesign, principle changes, permission expansion, new MCP access, hidden recurring AI cost, auto-merge of major changes.

## Documentation drift

Material changes to architecture, APIs, schema, env, permissions, analytics events, Ask Shirley tools, or deploy assumptions → update the canonical doc in `docs/` (or Worker markdown if that is the home). Update `PROJECT_STATE.md` when priority/status/known problems change.
