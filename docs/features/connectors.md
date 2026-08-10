# Read-only owner connectors

Scaffold for owner-private, MCP-ready document search. **Default-deny:** every connector is disabled until explicitly listed in Worker env `CONNECTORS_ENABLED`.

## Rules

- Owner-only (cookie / server identity)
- Read-only permissions
- Path traversal blocked in registry helpers
- Workers never read the Mac filesystem or Notes APIs directly — a future local companion indexes into D1

## Surfaces

| Surface          | Location                                                                    |
| ---------------- | --------------------------------------------------------------------------- |
| Registry         | `workers/portfolio-view-counter/src/connectors/`                            |
| D1 table         | `connector_documents` (migration `010`)                                     |
| HTTP             | `GET /api/owner/connectors`, `GET /api/owner/connectors/:name/documents?q=` |
| Ask Shirley tool | `search_connector_documents`                                                |

## Migration

```bash
npm run db:migrate:connectors          # remote
npm run db:migrate:connectors:local    # local
```

See `workers/portfolio-view-counter/DEVICE_API.md` and `docs/privacy-security.md`.
