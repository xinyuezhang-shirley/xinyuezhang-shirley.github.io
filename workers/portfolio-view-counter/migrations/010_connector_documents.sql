CREATE TABLE IF NOT EXISTS connector_documents (
  id TEXT PRIMARY KEY,
  connector_name TEXT NOT NULL,
  path TEXT,
  title TEXT,
  text TEXT NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'owner_private',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
