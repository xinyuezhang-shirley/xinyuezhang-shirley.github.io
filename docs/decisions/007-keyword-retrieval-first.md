# Keyword site retrieval first (embeddings deferred)

## Context

Ask Shirley needs grounded answers about Shirley’s work and site. Embeddings (Vectorize or OpenAI) improve recall but add cost, infra, and indexing ops.

## Decision

Ship a deterministic **keyword document index** over embedded public knowledge markdown (`documentIndex.ts`) with structured **provenance** on every hit. Defer hybrid/embedding retrieval until quality gaps are measured (live eval + owner feedback).

Owner private context remains separate SQL `LIKE` retrieval — not mixed into the public site index.

## Why

- Provenance and permission boundaries matter more than first-pass semantic recall.
- Keyword search is free, testable, and enough for many portfolio Q&A turns.
- Avoid recurring embedding cost before the agent runtime and eval harness are stable.

## Consequences

- Some paraphrased questions will miss; admit uncertainty rather than invent.
- Open question remains: Cloudflare Vectorize vs OpenAI embeddings when upgrading.
- Retrieval upgrades must preserve public/private separation (`004`) and treat retrieved text as DATA.

## Status

Accepted
