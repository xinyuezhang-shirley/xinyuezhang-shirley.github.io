# Siri / Shortcuts Thoughts API

Authenticated personal intake for private thoughts via iPhone Shortcuts.

## Deploy

```bash
cd workers/portfolio-view-counter
npm run db:migrate:intake          # remote D1 migration 006
npm run deploy
```

Set secrets (never commit):

```bash
# Generate
openssl rand -base64 48

# Single token
echo -n 'YOUR_TOKEN' | wrangler secret put THOUGHTS_API_TOKEN

# Optional rotation (comma-separated, either token works)
echo -n 'tokenA,tokenB' | wrangler secret put THOUGHTS_API_TOKENS
```

Requires an existing owner user (`OWNER_PASSWORD_HASH` / seeded `shirley` user).

## Endpoints

Base: `https://portfolio-view-counter.<your-subdomain>.workers.dev`

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/thoughts` | Create thought (default private, source siri) |
| `GET` | `/api/thoughts` | List newest first (`visibility`, `source`, `archived`, `limit`, `cursor`) |
| `PATCH` | `/api/thoughts/:id` | Update `content`, `visibility`, `archived` |
| `DELETE` | `/api/thoughts/:id` | Soft-delete (archive) |

All require:

```
Authorization: Bearer <token>
Content-Type: application/json
```

### Create example

```bash
curl -X POST "$WORKER_URL/api/thoughts" \
  -H "Authorization: Bearer $THOUGHTS_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "A test thought from the command line.",
    "visibility": "private",
    "source": "siri"
  }'
```

Success:

```json
{
  "success": true,
  "message": "Thought saved.",
  "thought": {
    "id": "th_…",
    "content": "…",
    "visibility": "private",
    "source": "siri",
    "createdAt": "2026-08-05T12:00:00.000Z",
    "updatedAt": "2026-08-05T12:00:00.000Z",
    "archived": false
  }
}
```

## iPhone Shortcut

1. **Dictate Text**
2. **Get Contents of URL**
   - Method: POST
   - URL: `https://…workers.dev/api/thoughts`
   - Headers: `Authorization` = `Bearer <token>`, `Content-Type` = `application/json`
   - Request Body: JSON

```json
{
  "content": "<Dictated Text>",
  "visibility": "private",
  "source": "siri"
}
```

3. Show `Thought saved.` (or parse `message` from the response)

Omit `visibility` safely — the API defaults to **private**.

## Security notes

- Token lives only in Worker secrets + your Shortcut (device access = token access).
- Rotate by setting a new `THOUGHTS_API_TOKEN` or dual `THOUGHTS_API_TOKENS`.
- Private thoughts are never returned from `/api/thoughts/public`.
- CORS is narrow; Shortcuts do not need browser CORS.
- Tokens and full private bodies are not logged.

## Owner UI

On `/thoughts/passing` while owner mode is active: add, edit, copy, filter by visibility/source, archive/delete with confirm.
