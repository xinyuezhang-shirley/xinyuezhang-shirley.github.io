/** Pre-indexed connector document rows in D1 — Workers never read external FS directly. */

export type ConnectorDocumentRow = {
  id: string;
  connector_name: string;
  path: string | null;
  title: string | null;
  text: string;
  visibility: string;
  created_at: number;
  updated_at: number;
};

export async function searchConnectorDocuments(
  db: D1Database,
  connectorName: string,
  query: string,
  limit = 20,
): Promise<ConnectorDocumentRow[]> {
  const lim = Math.min(Math.max(limit, 1), 50);
  const q = query.trim().slice(0, 200);

  if (!q) {
    const result = await db
      .prepare(
        `SELECT id, connector_name, path, title, text, visibility, created_at, updated_at
         FROM connector_documents
         WHERE connector_name = ?
         ORDER BY updated_at DESC
         LIMIT ?`,
      )
      .bind(connectorName, lim)
      .all<ConnectorDocumentRow>();
    return result.results ?? [];
  }

  const like = `%${q.replace(/[%_]/g, "")}%`;
  const result = await db
    .prepare(
      `SELECT id, connector_name, path, title, text, visibility, created_at, updated_at
       FROM connector_documents
       WHERE connector_name = ?
         AND (text LIKE ? OR IFNULL(title, '') LIKE ? OR IFNULL(path, '') LIKE ?)
       ORDER BY updated_at DESC
       LIMIT ?`,
    )
    .bind(connectorName, like, like, like, lim)
    .all<ConnectorDocumentRow>();
  return result.results ?? [];
}
