-- Owner-taught Q&A: reviewed answers may be retrieved in public Ask Shirley chats.

CREATE TABLE IF NOT EXISTS public_answers (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  topic TEXT NOT NULL,
  aliases_json TEXT,
  status TEXT NOT NULL DEFAULT 'candidate',
  source_conversation_id TEXT,
  source_message_id TEXT UNIQUE,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  reviewed_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_public_answers_status_topic
  ON public_answers(status, topic, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_public_answers_user_status
  ON public_answers(user_id, status, updated_at DESC);
