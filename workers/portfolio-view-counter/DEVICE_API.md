# Device API notes

Future physical interfaces (cyberdeck, watch, voice assistants) call the same Worker as the web SPA. Authorization is enforced server-side — never trust client role claims.

## Endpoints

| Endpoint | Method | Purpose |
| -------- | ------ | ------- |
| `/api/ask-shirley` | POST | Chat with Ask Shirley (public or owner mode) |
| `/api/thoughts` | POST | Create owner thoughts via Siri / Shortcuts bearer token |

## Authorization

Use **one** of:

1. **Owner session cookie** — HttpOnly cookie from `/api/auth/owner` or in-chat `/owner …` login (browser / embedded web views with credentials).
2. **Thoughts bearer token** — `Authorization: Bearer <THOUGHTS_API_TOKEN>` for `/api/thoughts` only (already supported for Siri).

Owner-only connector routes (`/api/owner/connectors*`) require the owner session cookie. Bearer thoughts tokens do not grant connector access.

## Optional client device header

Devices may send:

```http
X-Client-Device: cyberdeck|watch|voice|web
```

Ask Shirley logs this value on successful model responses (`ask_model_ok.client_device`). It does **not** change behavior, permissions, or rate limits today.

## Connectors (owner read-only)

Pre-indexed external sources (ChatGPT export, filesystem allowlist companion, etc.) are searched via:

- `GET /api/owner/connectors` — list connector configs (all disabled by default)
- `GET /api/owner/connectors/:name/documents?q=` — search indexed chunks (empty when disabled)
- Ask Shirley tool `search_connector_documents` (owner session only)

Enable connectors with wrangler var `CONNECTORS_ENABLED` (comma-separated names). Workers never read the Mac filesystem directly; a future local companion upserts into D1 `connector_documents`.

## CORS / origin

Browser clients must use an allowed origin with `credentials: "include"`. Bearer-only device clients hitting `/api/thoughts` do not require Origin.
