# Ask Shirley

## Role

Shared intelligence layer for the personal digital ecosystem — website chat is one interface, not the whole product.

## Behavioral contract

- Understand → retrieve/tools → reason → **then** speak in Shirley’s voice.
- Do not enforce artificial brevity or forced follow-up questions.
- Do not hallucinate personal facts; retrieve or admit uncertainty.
- Public mode: public site knowledge + visitor session only.
- Owner mode: + private thoughts, notes, memories, analytics tools (server-gated).

## Current implementation

- Endpoint: `POST /api/ask-shirley` on the Worker.
- **Agent runtime** (`workers/portfolio-view-counter/src/agent/`): intent → keyword site retrieval (provenance) → tools → two-stage prompt (intelligence + voice) → model call.
  - `permissions.ts` — domain access by role
  - `documentIndex.ts` — keyword search over embedded `knowledge/*.md`
  - `intent.ts` / `modelRouter.ts` — complexity + tier (`cheap` / `strong`)
  - `observability.ts` — `requestId` + turn trace shape (tokens/cost when available)
  - `provenance.ts` — structured source refs
  - `runtime.ts` — `runAskShirleyAgent` (wired from `routes/askShirley.ts`)
- Model: `OPENAI_MODEL` override wins; otherwise router picks `gpt-4.1-mini` (cheap) or `gpt-4.1` (strong) via OpenAI Responses API. Still a single model call per turn (no full tool loop).
- Owner retrieval: SQL `LIKE` over memories/notes (separate from site index).
- Tools: registry + heuristic planner (max 2); includes owner-only `search_connector_documents` (connectors **default-deny**).
- Response fields: `requestId`, `sources` (public provenance), `citations` (tool links). Owner + Worker `ASK_SHIRLEY_DEBUG=true` also gets `debugTrace` (intent, sources, tools, model tier, latency, tokens, estimated cost). SPA logs `debugTrace` to the browser console in owner mode — no dedicated Insights chrome yet.

## Target direction

Hybrid / embedding retrieval, fuller tool loop, richer owner observability UI. Intelligence and persona prompts stay separated. See ADRs `001`, `002`, `004`, `005`, `007`.

## Testing

```bash
npm run test:ask-shirley        # fast / mocked — CI safe (+ visitor thoughts smoke)
npm run test:ask-shirley:live   # real model — manual / explicit
npm run ask-shirley:eval        # legacy offline heuristic coverage
npm run test:worker             # includes agent-runtime unit tests
```

HTTP 200 is not success. Eval rubric: grounding, no private leak, no fabrication, appropriate length, natural voice, no forced question every turn. Details in `docs/testing.md`.

## Cost

Do not add recurring LLM calls for deterministic work (aggregations, permissions, parsing). New recurring model usage needs documentation + approval if material. Debug traces expose estimated USD per turn when token usage is present.
