-- Digest email mode, last digest timestamp, owner observations from signals.
-- Apply: npm run db:migrate:digest (--remote for prod)

ALTER TABLE analytics_settings ADD COLUMN digest_mode TEXT NOT NULL DEFAULT 'every_n_views';
ALTER TABLE analytics_settings ADD COLUMN last_digest_at INTEGER NOT NULL DEFAULT 0;
ALTER TABLE analytics_settings ADD COLUMN digest_min_meaningful_sessions INTEGER NOT NULL DEFAULT 3;

CREATE TABLE IF NOT EXISTS site_observations (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  observation TEXT NOT NULL,
  supporting_metrics TEXT,
  confidence REAL,
  status TEXT NOT NULL DEFAULT 'open',
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS site_observations_status ON site_observations (status, created_at);
