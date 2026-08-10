# Public/private knowledge is permission-separated

## Context

Owner memories, private thoughts, and analytics must not leak to public chat.

## Decision

Enforce domains at the tool/retrieval layer using server-resolved identity. Prompts may remind the model but are not the control plane.

## Why

LLMs are not trustworthy permission systems.

## Consequences

New tools declare `allowedRoles`; public retrieval never loads owner-private corpora.

## Status

Accepted
