# Analytics digest + observations

Owner-facing intelligence from aggregate session signals — no raw event dumps, no fingerprinting, no keystroke logging.

## Pipeline

1. SPA emits allowlisted anonymous events (`src/lib/analytics.ts`)
2. Worker ingest normalizes aliases (`schema.ts` → canonical names)
3. **Deterministic** `buildSessionSummary` / `deriveSignals` / `shapeDigestAnswers`
4. Optional LLM narrative only over the compact digest JSON (never raw events)
5. Resend email + `site_observations` rows (suggestions only)
6. Append redacted Ask Shirley conversation counts and recent questions (owner email only)
7. Append a ranked learning inbox (owner corrections, candidate answers, common-question/content-gap/failure signals) and mirror it to the shared assistant inbox at most once per day

## Worker modules

| Module                | Role                                                                     |
| --------------------- | ------------------------------------------------------------------------ |
| `sessionAggregate.ts` | `buildSessionSummary`, `deriveSignals`, `shapeDigestAnswers` (pure)      |
| `digest.ts`           | `buildDigestPayload`, `formatDigestNarrative`, `generateDigestNarrative` |
| `observations.ts`     | Persist signals as `site_observations`; normalize types                  |
| `emailReport.ts`      | `maybeSendThresholdEmail`, `maybeSendMeaningfulSessionsDigest`           |

## Client events (practical set)

Emitted without fingerprinting:

- page: `session_started`, `page_viewed`, `page_exited` / `page_left`, `scroll_depth`, `active_time` / `engagement_heartbeat`
- project: `project_opened` (route `/work/:slug` + `data-analytics-category="project"`)
- photo: `photo_opened`
- thought: `thought_opened`, `visitor_thought_submitted`
- dream: `dream_interaction`
- ask: `ask_shirley_opened` / `chat_opened`, `ask_shirley_question` / `chat_message_sent`
- resume/contact: `resume_opened`, `resume_downloaded` / `file_downloaded`, contact clicks
- external: `external_link_opened` / `external_link_clicked`

## Digest email answers

Deterministic snapshot always includes:

- Interest
- Ignore (shallow exits)
- Paths
- Resume / contact
- Questions (Ask Shirley)
- Abandoned
- Baseline (median active time / page views; careful when &lt; 5 sessions)

## Owner observation types

Canonical types (migration `008` `site_observations.type`):

| Type                 | Meaning                                                     |
| -------------------- | ----------------------------------------------------------- |
| `HIGH_INTEREST`      | Sustained attention / deep content engagement               |
| `LOW_ENGAGEMENT`     | Quick shallow exit                                          |
| `COMMON_QUESTION`    | Repeated Ask Shirley usage (themes in Insights transcripts) |
| `CONTENT_GAP`        | Paths opened often but rarely held                          |
| `NAVIGATION_PATTERN` | Recurring path pairs                                        |
| `FAILED_INTERACTION` | Chat/tool errors                                            |
| `SITE_SUGGESTION`    | Owner-facing suggestion only                                |

**Hard rule:** Ask Shirley must **not** autonomously rewrite production website content from observations. Accept/dismiss is owner-driven in Insights.

## Email modes

- `every_n_views` — legacy visit counter + digest (fallback template if OpenAI absent).
- `meaningful_sessions` — digest when `digest_min_meaningful_sessions` engaged visits since `last_digest_at`.
- `no_emails`

Configurable in Insights → Data controls (requires migration 008 columns).

## Owner API

- `GET /api/owner/analytics/observations?status=open`
- `PATCH /api/owner/analytics/observations/:id` `{ "status": "accepted"|"dismissed"|"open" }`
- `PATCH /api/owner/analytics/settings` — `digest_mode`, `digest_min_meaningful_sessions`, …
- `GET /api/owner/analytics/chat/export.md?range=7d|30d|all` — owner-only redacted Markdown archive

Public Ask Shirley usage is capped at 20 successful model turns per visitor per UTC day by
default (`ASK_SHIRLEY_PUBLIC_DAILY_MAX`). Owner mode is exempt.

## Migration

From repo root (wrappers) or Worker package:

```bash
npm run db:migrate:digest          # remote D1
npm run db:migrate:digest:local    # local D1
```

Then deploy the Worker and publish the SPA.

## Tests

```bash
npm run test:digest-smoke          # root — aggregation + digest shaping (no network)
npm run test:worker                # vitest suite (includes sessionAggregate)
# targeted:
cd workers/portfolio-view-counter && npx vitest run tests/sessionAggregate.test.ts
```

See also `workers/portfolio-view-counter/ANALYTICS.md`.
