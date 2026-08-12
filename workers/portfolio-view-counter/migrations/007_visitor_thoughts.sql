-- Visitor-written Thoughts foyer papers (moderated, separate from owner thoughts)
-- Run: wrangler d1 execute portfolio-views --remote --file=./migrations/007_visitor_thoughts.sql

CREATE TABLE IF NOT EXISTS visitor_thoughts (
  id TEXT PRIMARY KEY,
  content TEXT NOT NULL,
  display_name TEXT,
  moderation_status TEXT NOT NULL DEFAULT 'pending',
  moderation_reason TEXT,
  created_at INTEGER NOT NULL,
  moderated_at INTEGER,
  moderated_by TEXT,
  ip_hash TEXT,
  user_agent_hash TEXT
);

CREATE INDEX IF NOT EXISTS idx_visitor_thoughts_status
  ON visitor_thoughts(moderation_status, created_at DESC);
