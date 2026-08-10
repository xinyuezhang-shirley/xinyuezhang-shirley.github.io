# Intelligence and personality are separate

## Context

Character-style prompting improved warmth but can suppress depth when brevity/persona rules dominate factual answers.

## Decision

Separate concerns: retrieve/reason first; apply Shirley voice last. Do not encode “always short” or “always ask a question” as hard rules.

## Why

The product goal is an intelligent Shirley, not a short imitation.

## Consequences

Prompt/runtime architecture should stage intelligence before voice; evals score grounding and depth, not only vibe.

## Status

Accepted (target architecture; incremental migration)
