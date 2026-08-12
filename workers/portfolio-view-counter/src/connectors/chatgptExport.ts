/**
 * ChatGPT export connector — indexes owner-uploaded export JSON (upload path TBD).
 * Search reads pre-indexed rows from D1 `connector_documents` when enabled.
 */

import { searchConnectorDocuments } from "./documents";
import { getConnector, type ConnectorEnv } from "./registry";
import type { ConnectorDocumentRow } from "./documents";

export async function searchChatGptExport(
  env: ConnectorEnv,
  db: D1Database,
  query: string,
  limit = 20,
): Promise<ConnectorDocumentRow[]> {
  const connector = getConnector(env, "chatgpt_export");
  if (!connector?.enabled) return [];
  return searchConnectorDocuments(db, "chatgpt_export", query, limit);
}

/** Future: parse owner-uploaded ChatGPT export JSON into `connector_documents`. */
export async function indexChatGptExport(
  _env: ConnectorEnv,
  _db: D1Database,
  _exportJson: unknown,
): Promise<{ indexed: number }> {
  return { indexed: 0 };
}
