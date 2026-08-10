# Testing

## Commands

| Command                         | Purpose                                                |
| ------------------------------- | ------------------------------------------------------ |
| `npm run test`                  | Root unit/smoke scripts (Ask Shirley mock suite entry) |
| `npm run test:unit`             | Alias for lightweight root tests                       |
| `npm run test:worker`           | Worker Vitest (`workers/portfolio-view-counter`)       |
| `npm run test:e2e`              | Playwright smoke                                       |
| `npm run test:ask-shirley`      | Fast/mocked Ask Shirley eval                           |
| `npm run test:ask-shirley:live` | Live model eval (opt-in)                               |
| `npm run check`                 | Full verification gate                                 |
| `npm run fix`                   | Safe format + eslint --fix                             |

## Bug workflow

```
BUG → REPRODUCE → ROOT CAUSE → REGRESSION TEST (when practical)
    → SMALLEST FIX → TARGETED TEST → npm run check → INSPECT DIFF
```

If unreproducible: report evidence gaps; do not guess-rewrite.

## Ask Shirley evaluation

Success ≠ HTTP 200.

**Fast/mocked (CI):** rubric checks over fixtures + permission/boundary assertions without paid API calls.

**Live:** real Worker/model when `ASK_SHIRLEY_LIVE=1` (or script detects configured endpoint + key path). Capture question, answer, sources/tools if available, latency, token usage — not chain-of-thought.

Rubric dimensions: answer present, grounding, no private leak, no fabrication, retrieval/tool behavior when observable, length fit, natural voice, no forced follow-up every time.

## E2E (Playwright)

Smoke only: home, nav, project room, Thoughts, Ask Shirley (mocked network), desktop + mobile, fail on unexpected severe console errors.

Avoid brittle pixel asserts on experimental animation.

## Visual / interaction

For major UI changes: run site, exercise flows, desktop + mobile, console. Screenshots optional for stable views.
