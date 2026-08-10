# Visitor Thoughts Foyer

Visitors can leave short notes on the Thoughts foyer desk. Submissions are stored **verbatim** (no AI rewrite), rate-limited, sanitized, and held for owner moderation before appearing publicly.

## Product constraints

- Non-social: no likes, replies, threads, or ranking
- Moderation: `pending` → `approved` (public) or `rejected` (hidden)
- Shirley's own passing/public/permanent thoughts remain separate (`author_kind: shirley`)
- Approved visitor papers appear with `author_kind: visitor` and optional `display_name`

See `docs/decisions/003-visitor-thoughts-non-social.md`.

## Deploy

```bash
cd workers/portfolio-view-counter
npm run db:migrate:visitor          # remote D1 migration 007
# or: npm run db:migrate:visitor:local
npm run deploy
```

## Validation

| Field         | Rule                                  |
| ------------- | ------------------------------------- |
| `content`     | 20–2000 chars after HTML strip + trim |
| `displayName` | optional, ≤ 40 chars after sanitize   |

## Public APIs

### Submit a visitor thought

`POST /api/thoughts/visitor` (allowed Origin only; 5 submissions / IP / hour)

```json
{ "content": "…", "displayName": "optional" }
```

Response `201`:

```json
{ "ok": true, "id": "vth_…", "status": "pending" }
```

Errors: `empty`, `too_short`, `too_long`, `invalid_name`, `rate_limit`.

### Foyer desk listing

`GET /api/thoughts/public?filter=all|shirley|visitors&limit=`

- `filter=all` — Shirley public scraps + approved visitor papers, newest first
- `filter=shirley` — owner public/passing/permanent thoughts only
- `filter=visitors` — approved visitor papers only
- omit `filter` — legacy weighted passing-thought selection (unchanged)

Response:

```json
{
  "items": [
    {
      "id": "vth_…",
      "text": "…",
      "author_kind": "visitor",
      "display_name": "Guest",
      "created_at": 1234567890
    },
    {
      "id": "th_…",
      "text": "…",
      "author_kind": "shirley",
      "display_name": null,
      "created_at": 1234567890,
      "title": null,
      "type": "fragment",
      "visibility": "passing",
      "pinned": false
    }
  ]
}
```

## Owner APIs

Require owner session cookie.

| Method | Path                                         | Purpose                    |
| ------ | -------------------------------------------- | -------------------------- |
| `GET`  | `/api/owner/visitor-thoughts?status=pending` | Moderation queue           |
| `POST` | `/api/owner/visitor-thoughts/:id/approve`    | Publish to foyer           |
| `POST` | `/api/owner/visitor-thoughts/:id/reject`     | `{ "reason": "optional" }` |

Queue items include `ip_hash` (hashed, for abuse review) — never exposed publicly.

## Storage

Table `visitor_thoughts` (migration `007_visitor_thoughts.sql`), separate from owner `thoughts` rows.

## Frontend

SPA is wired:

- `/thoughts` — foyer entry
- `/thoughts/passing` — desk listing, visitor submit form, ALL / SHIRLEY / VISITORS filters (`filter=`), owner moderation queue when authenticated
- Client helpers: `src/lib/archiveApi.ts`
- Smoke: `npm run test:visitor-thoughts` (also pulled into `npm run test:ask-shirley`)
