import { newId } from "../lib/crypto";

export const FEEDBACK_TYPES = new Set([
  "wrong_fact",
  "wrong_tone",
  "too_enthusiastic",
  "too_long",
  "too_generic",
  "private",
  "outdated",
  "missing_nuance",
  "helpful",
]);

export type LearningFeedbackInput = {
  conversationId?: string | null;
  responseText: string;
  feedbackType: string;
  correctionText?: string | null;
  sourceDevice?: string | null;
};

export async function createLearningFeedback(
  db: D1Database,
  userId: string,
  input: LearningFeedbackInput,
) {
  const now = Date.now();
  const row = {
    id: newId("feedback"),
    user_id: userId,
    conversation_id: input.conversationId?.slice(0, 100) || null,
    response_text: input.responseText.trim().slice(0, 4000),
    feedback_type: input.feedbackType,
    correction_text: input.correctionText?.trim().slice(0, 4000) || null,
    status: input.feedbackType === "helpful" ? "resolved" : "open",
    source_device: input.sourceDevice?.slice(0, 64) || null,
    created_at: now,
    resolved_at: input.feedbackType === "helpful" ? now : null,
  };
  await db.prepare(
    `INSERT INTO learning_feedback
     (id,user_id,conversation_id,response_text,feedback_type,correction_text,status,source_device,created_at,resolved_at)
     VALUES (?,?,?,?,?,?,?,?,?,?)`,
  ).bind(
    row.id, row.user_id, row.conversation_id, row.response_text, row.feedback_type,
    row.correction_text, row.status, row.source_device, row.created_at, row.resolved_at,
  ).run();
  return row;
}

export async function listLearningInbox(db: D1Database, userId: string, limit = 50) {
  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const [feedback, answers, observations] = await Promise.all([
    db.prepare(
      `SELECT id, 'correction' AS kind, feedback_type AS label, correction_text AS summary,
              response_text AS context, status, created_at
       FROM learning_feedback WHERE user_id = ? AND status = 'open'
       ORDER BY created_at DESC LIMIT ?`,
    ).bind(userId, safeLimit).all(),
    db.prepare(
      `SELECT id, 'public_answer' AS kind, topic AS label, question AS summary,
              answer AS context, status, created_at
       FROM public_answers WHERE user_id = ? AND status = 'candidate'
       ORDER BY created_at DESC LIMIT ?`,
    ).bind(userId, safeLimit).all(),
    db.prepare(
      `SELECT id, 'site_signal' AS kind, type AS label, observation AS summary,
              evidence_json AS context, status, created_at
       FROM site_observations WHERE status = 'open'
         AND type IN ('COMMON_QUESTION','CONTENT_GAP','FAILED_INTERACTION')
       ORDER BY confidence DESC, created_at DESC LIMIT ?`,
    ).bind(safeLimit).all(),
  ]);
  return [...(feedback.results || []), ...(answers.results || []), ...(observations.results || [])]
    .sort((a, b) => Number((b as Record<string, unknown>).created_at) - Number((a as Record<string, unknown>).created_at))
    .slice(0, safeLimit);
}

export async function updateLearningFeedback(
  db: D1Database,
  userId: string,
  id: string,
  status: "open" | "resolved" | "dismissed",
) {
  const result = await db.prepare(
    `UPDATE learning_feedback SET status = ?, resolved_at = ? WHERE id = ? AND user_id = ?`,
  ).bind(status, status === "open" ? null : Date.now(), id, userId).run();
  return (result.meta.changes ?? 0) > 0;
}

export async function formatLearningDigest(db: D1Database): Promise<string> {
  const owner = await db.prepare("SELECT id FROM users WHERE username = 'shirley' LIMIT 1")
    .first<{ id: string }>();
  if (!owner) return "Learning inbox: owner profile is not initialized yet.";
  const items = await listLearningInbox(db, owner.id, 8);
  if (!items.length) return "Learning inbox: nothing needs your review.";
  const lines = ["Learning inbox — things worth noticing:"];
  for (const item of items.slice(0, 5) as Array<Record<string, unknown>>) {
    lines.push(`  • [${String(item.kind)} / ${String(item.label || "review")}] ${String(item.summary || item.context || "Review item").slice(0, 220)}`);
  }
  if (items.length > 5) lines.push(`  • +${items.length - 5} more in Owner mode`);
  return lines.join("\n");
}
