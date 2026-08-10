/**
 * Filesystem allowlist connector — **Worker stub only**.
 *
 * Cloudflare Workers cannot read the owner's Mac filesystem. A future local
 * companion service would scan allowlisted paths and upsert chunks into D1
 * `connector_documents` (migration 010). This Worker module only searches
 * pre-indexed rows when the connector is enabled.
 *
 * Do not invent unsafe Mac Notes or filesystem APIs here — default deny.
 */

import { searchConnectorDocuments, type ConnectorDocumentRow } from "./documents";
import { getConnector, preventPathTraversal, type ConnectorEnv } from "./registry";

export async function searchFilesystemAllowlist(
  env: ConnectorEnv,
  db: D1Database,
  query: string,
  limit = 20,
  pathFilter?: string | null,
): Promise<ConnectorDocumentRow[]> {
  const connector = getConnector(env, "filesystem_allowlist");
  if (!connector?.enabled) return [];

  if (pathFilter) {
    const allowed = (connector.allowedPaths ?? []).some((base) =>
      preventPathTraversal(base, pathFilter),
    );
    if (!allowed) return [];
  }

  return searchConnectorDocuments(db, "filesystem_allowlist", query, limit);
}

/** Future companion-only: scan allowlisted paths and upsert indexed chunks. */
export async function indexFilesystemAllowlist(
  _env: ConnectorEnv,
  _db: D1Database,
): Promise<{ indexed: number }> {
  return { indexed: 0 };
}
