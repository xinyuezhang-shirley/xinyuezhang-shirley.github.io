-- Intake source for thoughts (Siri / website / chat / import)
-- Run: wrangler d1 execute portfolio-views --remote --file=./migrations/006_thoughts_intake_source.sql

ALTER TABLE thoughts ADD COLUMN intake_source TEXT NOT NULL DEFAULT 'website';

CREATE INDEX IF NOT EXISTS idx_thoughts_owner_source
  ON thoughts(owner_id, intake_source, created_at DESC);
