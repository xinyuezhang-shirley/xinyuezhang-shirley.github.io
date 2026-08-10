# Site Insights — first-party analytics

Private analytics for the portfolio + Ask Shirley, gated by owner chatbot login.

## Architecture

```
Browser (SPA)
  ├─ AnalyticsProvider → page_viewed / engagement / clicks
  ├─ POST /api/analytics/events   (public, allowlisted, rate-limited)
  └─ POST /view                   (legacy session counter + email trigger)

Ask Shirley
  └─ records chat_usage_events + redacted visitor_chat_messages (public only)

Owner
  └─ GET /api/owner/analytics/*   (HttpOnly cookie session required)
  └─ GET/PATCH /api/owner/analytics/observations
  └─ /insights UI
```

## What is collected

- Page views, active engagement time (visibility + inactivity cutoff)
- Explicit clicks via `data-analytics-id`
- Semantic events: `thought_opened`, `ask_shirley_question`, `project_opened`, etc.
- Referrer **domain** + UTM source/medium/campaign
- Approximate geo from Cloudflare `request.cf` (country/region/city)
- Device/browser family from UA (also bot heuristic)
- Chatbot operational usage (tokens, latency, tools, estimated cost)
- Redacted **public** visitor questions (never owner auth / owner chats)

Client alias names (e.g. `page_left`, `ask_shirley_question`) are normalized server-side to canonical storage names — old clients keep working.

## What is NOT collected

- Passwords, `/owner` credentials, session tokens, API keys
- Full IP addresses
- Fingerprints, mouse coords, keystrokes, session replay
- Full referrer URLs with query strings
- Private owner conversation contents in visitor analytics
- Arbitrary DOM text

## Digest emails

Settings (`analytics_settings`):

| Field | Purpose |
| ----- | ------- |
| `digest_mode` / `email_mode` | `every_n_views` (default), `meaningful_sessions`, or `no_emails` |
| `digest_min_meaningful_sessions` | Threshold for meaningful-session digests (default 3) |
| `last_digest_at` | Last digest send timestamp |

- **every_n_views**: legacy `/view` counter + compact digest narrative (OpenAI optional).
- **meaningful_sessions**: digest when enough engaged sessions accumulate since `last_digest_at`; also checked after `session_ended` ingest.
- Without `OPENAI_API_KEY`, digests use a deterministic template from aggregates only (no raw events).

Digest pipeline: `buildDigestPayload` → `deriveSignals` + `shapeDigestAnswers` → `formatDigestNarrative` / optional `generateDigestNarrative` → Resend email + `site_observations` rows.

Observation types: `HIGH_INTEREST`, `LOW_ENGAGEMENT`, `COMMON_QUESTION`, `CONTENT_GAP`, `NAVIGATION_PATTERN`, `FAILED_INTERACTION`, `SITE_SUGGESTION`. Suggestions only — Ask Shirley must not autonomously rewrite production content.

## Migrate + deploy

```bash
cd workers/portfolio-view-counter
npm run db:migrate:analytics:local   # if fresh
npm run db:migrate:digest:local      # local digest + observations
npm run db:migrate:digest            # remote
npm run deploy
```

Frontend: rebuild/publish Pages so `/insights` and the tracker ship.

## Verify

1. Visit a few pages on production → Insights → Pages shows views (after owner login).
2. Leave a tab inactive → active time should not grow unbounded.
3. Click a control with `data-analytics-id` → Interactions.
4. Open a thought scrap → `thought_opened` accepted in Worker logs.
5. Ask a public chatbot question → `ask_shirley_question` + Visitor questions.
6. Owner chat does **not** appear under Visitor questions.
7. Every N human `/view` increments → digest or legacy Resend email.
8. Set `digest_mode=meaningful_sessions` → digest after enough engaged visits.
9. GET `/api/owner/analytics/observations` returns open signals.
10. Chat a few turns → AI usage tokens/cost update (estimated).
11. Logged-out `/insights` redirects to `/ask`; API returns 401.

## Limitations

- Visitor uniqueness is first-party localStorage — clears with storage, not cross-device.
- Bot detection is UA heuristics only.
- Geo is edge-approximate; min-count ≥2 hides rare locations.
- Model cost is local estimate from `model_pricing`, not OpenAI invoices.
- Signals use careful language when sample size &lt; 5 sessions.
- Charts are table-first (no heavy chart library).
