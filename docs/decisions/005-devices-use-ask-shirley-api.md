# Physical devices use the Ask Shirley API

## Context

Future cyberdeck/watch/voice hardware could embed local models or call the site.

## Decision

Devices authenticate to the same intelligence API; they do not contain a separate agent stack.

## Why

One memory, one permission model, one provenance story.

## Consequences

Keep a clean authenticated HTTP API; avoid baking intelligence into clients.

## Status

Accepted (forward-looking)
