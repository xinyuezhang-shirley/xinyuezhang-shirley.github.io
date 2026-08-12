# Visitor thoughts are non-social

## Context

Visitors may leave notes in the Thoughts Foyer.

## Decision

No likes, replies, threads, or ranking. Moderation publishes unchanged, holds, or rejects — never AI-rewrites submissions.

Moderation queue (server-enforced):

1. `POST /api/thoughts/visitor` → store verbatim as `pending` (rate-limited, sanitized).
2. Owner approves or rejects via `/api/owner/visitor-thoughts/:id/{approve|reject}`.
3. Only `approved` visitor papers appear on the public foyer (`author_kind: visitor`).
4. Shirley’s own thoughts stay on the separate `thoughts` table (`author_kind: shirley`).

## Why

The metaphor is leaving a paper in a foyer, not a comment section. Verbatim + human moderation preserves trust and avoids LLM rewriting of visitor voice.

## Consequences

Data model and UI must avoid social-feed patterns; abuse controls (rate limit, IP hash for owner review only) still apply. SPA desk + owner queue are live; keep product tone archival, not social.

## Status

Accepted
