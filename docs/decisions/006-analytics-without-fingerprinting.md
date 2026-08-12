# Analytics without identity fingerprinting

## Context

Need to understand what visitors find interesting without invasive tracking.

## Decision

Anonymous session/event analytics with safe metadata only. No keystroke logging, no fingerprinting, no storing form bodies as analytics. Digests use aggregates before any LLM.

## Why

Lived-in traces ≠ surveillance.

## Consequences

Event schema stays allowlisted; LLM digests never receive raw mouse streams.

## Status

Accepted
