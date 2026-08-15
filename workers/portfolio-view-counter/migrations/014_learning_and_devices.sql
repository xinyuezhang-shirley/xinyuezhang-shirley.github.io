-- Human-in-the-loop corrections and revocable desktop/device credentials.
CREATE TABLE IF NOT EXISTS learning_feedback (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  conversation_id TEXT,
  response_text TEXT NOT NULL,
  feedback_type TEXT NOT NULL,
  correction_text TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  source_device TEXT,
  created_at INTEGER NOT NULL,
  resolved_at INTEGER,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_learning_feedback_owner_status
  ON learning_feedback(user_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS device_credentials (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  scopes TEXT NOT NULL DEFAULT 'ask,notifications,tasks,feedback',
  created_at INTEGER NOT NULL,
  last_used_at INTEGER,
  revoked_at INTEGER,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_device_credentials_owner
  ON device_credentials(user_id, created_at DESC);
