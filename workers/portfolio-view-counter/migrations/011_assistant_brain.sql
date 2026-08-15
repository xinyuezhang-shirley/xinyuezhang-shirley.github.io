-- Shared Shirley Brain: typed memories + assistant inbox/tasks.

ALTER TABLE memories ADD COLUMN memory_type TEXT NOT NULL DEFAULT 'recorded';
ALTER TABLE memories ADD COLUMN status TEXT NOT NULL DEFAULT 'approved';
ALTER TABLE memories ADD COLUMN evidence_json TEXT;
ALTER TABLE memories ADD COLUMN last_confirmed_at INTEGER;

UPDATE memories
SET memory_type = CASE
  WHEN category = 'preference' THEN 'preference'
  WHEN category = 'episodic' THEN 'episodic'
  ELSE 'recorded'
END,
status = 'approved',
last_confirmed_at = updated_at;

CREATE TABLE IF NOT EXISTS assistant_notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  source TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  action_url TEXT,
  actions_json TEXT,
  priority TEXT NOT NULL DEFAULT 'normal',
  status TEXT NOT NULL DEFAULT 'unread',
  occurred_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  read_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_assistant_notifications_user_status
  ON assistant_notifications(user_id, status, occurred_at DESC);

CREATE TABLE IF NOT EXISTS assistant_tasks (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  notes TEXT,
  source TEXT NOT NULL DEFAULT 'ask_shirley',
  due_at INTEGER,
  status TEXT NOT NULL DEFAULT 'open',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  completed_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_assistant_tasks_user_status_due
  ON assistant_tasks(user_id, status, due_at);
