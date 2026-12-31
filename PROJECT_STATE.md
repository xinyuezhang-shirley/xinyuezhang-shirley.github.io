# PROJECT_STATE

Agent-maintained living context. Keep concise. Update after meaningful work.
Do **not** silently rewrite product principles (`docs/product-principles.md`).

## Current Direction

The website is evolving from a portfolio into a holistic interactive digital representation of Shirley.

Ask Shirley is the shared intelligence layer behind:

- public website chat + floating popup
- owner mode
- memories / thoughts
- analytics intelligence / digests
- future cyberdeck / watch / physical interfaces (`X-Client-Device`)

## Current Priority

1. ~~AI-assisted engineering OS~~ — landed (`AGENTS.md`, `CLAUDE.md`, docs, `npm run check`, CI, Playwright, Ask Shirley evals)
2. Ask Shirley reliability + agent runtime — **implemented on `codex/ask-shirley-brain`**; deploy after migration 011
3. Visitor Thoughts Foyer — **API + SPA + e2e landed** (needs D1 migration 007 on production)
4. Traces / session aggregation / intelligent digest — **landed in Worker**; needs migration 008 + email mode config
5. Owner observations — API + digest wiring landed
6. Read-only connectors — **scaffold landed, default deny** (`CONNECTORS_ENABLED`)
7. Live Ask Shirley quality (embeddings decision still open)

## Current Implementation

- **Home:** Aftercurrent links five projects along a scroll route. Shared terms highlight related stops in place, without popup previews. Rooted has an illustrative decision page. The previous published site is preserved on `archive/site-2026-12-28`. Its shapes extend to the screen edges; project type grows at most 20%.
- **Header/footer:** one `Nav` and `Footer` for every page (`src/components/layout`). Positions follow the home page and are held by `site-chrome.css`; a page theme changes only the look. The name at upper left is identical everywhere. Visitor `/ask` stays immersive, without either.

- **Work:** a folder on a desk that opens and flips through five jobs on scroll, with a hanging badge (`src/work/folder`). Words live in `jobs.ts`; after editing them rerun `scripts/work-page-turns.mjs`. Ironclad Software Engineer II is reserved as TBD. The old catalogue list is gone, so MuseLab is reachable only by its URL and Ask Shirley. See `docs/features/work-folder.md`.
- **Projects:** `/projects` lists projects and research together (`src/content/projects.ts`); jobs stay under `/work`. Old `/research/*` and `/work/{muselab,echo,nommi,rooted}` addresses redirect. The résumé page is retired: `/resume` redirects to `/work`, and the PDF stays online but unlinked.
- **Poetry:** `/creative/poetry` is a zine whose photos arrive in pixels and whose poems type themselves in; one underlined phrase in each poem does what it says (`src/work/poetry`). See `docs/features/poetry-zine.md`.
- **Art and Photography:** `/creative/art` opens a four-room, 26-work exhibition with a scroll walk, room index and zoomable originals; `/creative/photography` is a field of prints passing through a lens, which turn over when opened. Both draw on one small WebGL canvas without a 3D library (`src/work/depth/stage.js`). See `docs/features/art-and-photography.md`.
- **NU Solar:** retired at Shirley's request (2026-12-28). `/work/systems-signals` redirects to `/work`; the old page is preserved on `archive/site-2026-12-28`.
- **SPA:** Vite/React/TS. GitHub Pages root `index.html` is a published shell; **build entry is `index.vite.html`** via `node scripts/build.mjs` (`npm run build`).
- **Worker:** `workers/portfolio-view-counter` — views, analytics, owner auth, Ask Shirley agent runtime, thoughts/writing, visitor thoughts moderation, connectors (disabled), device header logging.
- **Ask Shirley:** `runAskShirleyAgent` (intent → keyword site retrieval w/ provenance → tools → model route → prompt). API returns `requestId` + public `sources`; owner `debugTrace` (tokens/cost) when `ASK_SHIRLEY_DEBUG=true`. Client uses a 45-second timeout, retries one transient failure, preserves one user bubble for manual retry, and surfaces the request ID. Worker retries transient OpenAI failures once and falls back from the strong tier to the cheap tier. `max_output_tokens` is 1200.
- **Assistant brain:** migration 011 adds typed/confirmable memory plus a shared notifications inbox and task list under owner-only `/api/assistant/*` routes. Recorded facts/preferences are approved; inferred patterns remain candidates until approved.
- **Human-in-the-loop + LumiPet:** migration 014 adds explicit response corrections, a combined learning inbox, digest/pet surfacing, and revocable scoped device tokens. LumiPet chats through the same owner Ask Shirley runtime and stores its token in Keychain.
- **Thoughts desk (`/thoughts/passing`):** ALL / SHIRLEY / VISITORS filters; visitor leave-a-thought form (pending moderation); distinct visitor paper styling; owner approve/reject queue.
- **Analytics:** event allowlist + session aggregation → signals → digest narrative → optional LLM polish; owner observations (suggestion-only, no auto rewrite).
- **Connectors:** registry + filesystem allowlist + ChatGPT export types + migration 010; tools reject public; empty when disabled.

## Active Work

- Production apply migrations: `007_visitor_thoughts`, `008_analytics_digest`, `010_connector_documents`, `011_assistant_brain` (+ ensure `006` intake applied).
- Deploy Worker + publish SPA (`scripts/publish-pages.sh --force-root` when ready).
- Optional: live Ask Shirley eval (`npm run test:ask-shirley:live`).
- Embeddings provider choice still open (Vectorize vs OpenAI) — keyword retrieval remains default.

## Known Problems

- Repo on Desktop/iCloud: `vitest` / some Vite runs can hang when resolving Desktop `node_modules`; prefer `/tmp` copy or local non-iCloud clone for Worker tests.
- Duplicate `* 2.ts` Finder copies still in tree — ignore; prefer canonical filenames.
- TypeScript app config is non-strict; do not flip `strict: true` without a migration plan.
- Worker vitest peer dependency friction with wrangler/`@cloudflare/workers-types` on fresh `npm install` — use lockfile / `--legacy-peer-deps` if needed.

## Recent Decisions

See `docs/decisions/001`–`007`. Visitor thoughts non-social + moderation queue (`003`). Keyword retrieval first / embeddings deferred (`007`). Devices share Ask Shirley API. Analytics without fingerprinting. Connectors default-deny.

## Validation (latest agent run)

- `npm run test:ask-shirley` → **19/19** mock + retry policy + visitor wiring smoke
- `npm run ask-shirley:eval` → **13/13** offline
- Playwright (Chromium desktop+mobile against `vite preview`) → **8 passed / 4 skipped** (Ask retry, popup, mobile Thoughts, visitor form, site smoke)
- Worker vitest + TypeScript (isolated worktree): full suite → **83 passed**, `tsc --noEmit` PASS
- `npm run test:digest-smoke` → PASS

## Open Questions

- Embeddings provider for site retrieval (cost/quality) — Vectorize vs OpenAI.
- Whether CI should ever run live Ask Shirley evals (default: no).
- Production Siri thoughts API token / Shortcut completeness.
- Whether owner `debugTrace` should get Insights UI (currently console-only).
