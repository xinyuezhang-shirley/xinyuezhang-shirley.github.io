# Bugbot priorities

When reviewing changes in this repository, prioritize:

1. Public/private data leaks
2. Auth bypass / session confusion
3. Prompt injection and unauthorized tool use
4. Secrets / MCP credentials in client bundles or logs
5. Unsafe visitor-content handling (XSS, unescaped HTML, missing moderation)
6. Ask Shirley retrieval/tool regressions and permission mistakes
7. Broken analytics collection or PII creeping into events
8. Async/state errors that break chat or owner compose
9. UI regressions that break primary navigation or Ask Shirley

Do **not** flag intentionally experimental interaction or archival visual patterns merely because they are unconventional.

Prefer actionable findings with file paths. Ignore stylistic nits already covered by lint/format.
