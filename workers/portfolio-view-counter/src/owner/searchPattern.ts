/**
 * Cloudflare D1 limits LIKE/GLOB pattern size more aggressively than local SQLite.
 * Keep owner-memory search terms below that byte limit, including surrounding `%`.
 */
export function buildSafeLikePattern(input: string, maxTermBytes = 40): string {
  const cleaned = input.trim().replace(/[%_]/g, "");
  if (!cleaned) return "%";

  const encoder = new TextEncoder();
  let term = "";
  for (const character of cleaned) {
    const candidate = term + character;
    if (encoder.encode(candidate).byteLength > maxTermBytes) break;
    term = candidate;
  }

  return term ? `%${term}%` : "%";
}
