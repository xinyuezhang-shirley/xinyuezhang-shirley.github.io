# shirleyxzhang.com

Personal site for Shirley (Xinyue Zhang): interactive work/projects/creative rooms, Thoughts archive, and Ask Shirley.

Not a generic portfolio template — see `docs/product-principles.md`.

## Quick start

```bash
npm ci
cp .env.example .env.local   # optional local overrides
npm run dev                  # http://localhost:8080
```

Worker API (Ask Shirley, analytics, thoughts):

```bash
cd workers/portfolio-view-counter
npm ci
npm run dev
```

Point `VITE_ASK_SHIRLEY_ENDPOINT` / `VITE_VIEW_COUNTER_ENDPOINT` at the Worker (see `.env.example`).

## Common commands

| Command                         | Purpose                                                   |
| ------------------------------- | --------------------------------------------------------- |
| `npm run dev`                   | SPA dev server                                            |
| `npm run fix`                   | Format + ESLint autofix (safe only)                       |
| `npm run check`                 | Full health gate (format, lint, types, tests, build, e2e) |
| `npm run test:worker`           | Worker Vitest                                             |
| `npm run test:e2e`              | Playwright smoke                                          |
| `npm run test:ask-shirley`      | Fast/mocked Ask Shirley eval                              |
| `npm run test:ask-shirley:live` | Live model eval (explicit; needs endpoint)                |
| `npm run build`                 | Production SPA build                                      |

Skip e2e inside check: `CHECK_SKIP_E2E=1 npm run check`.

## Documentation

- Agent operating manual: `AGENTS.md`
- Living status: `PROJECT_STATE.md`
- Architecture / product / Ask Shirley / security / testing: `docs/`
- Worker-specific: `workers/portfolio-view-counter/*.md`

## Deploy (high level)

- **SPA:** GitHub Pages — `bash scripts/publish-pages.sh --force-root` then push the Pages-serving branch (see current workflow). Manual Actions deploy: `.github/workflows/pages.yml`.
- **Worker:** `cd workers/portfolio-view-counter && npm run deploy` (+ D1 migrations as needed).

CI validation (no deploy): `.github/workflows/ci.yml`.

## Agents

Any coding agent should read `AGENTS.md` + `PROJECT_STATE.md` first. Cursor rules live in `.cursor/rules/`. Claude Code reads `CLAUDE.md`.
