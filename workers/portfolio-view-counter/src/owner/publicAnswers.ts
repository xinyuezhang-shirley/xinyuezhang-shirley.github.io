/** Reviewed owner-taught answers plus deterministic interview gap detection. */

import { newId } from "../lib/crypto";

export type PublicAnswerStatus = "candidate" | "approved" | "rejected" | "archived";

export type PublicAnswerRow = {
  id: string;
  user_id: string;
  question: string;
  answer: string;
  topic: string;
  aliases_json: string | null;
  status: PublicAnswerStatus;
  source_conversation_id: string | null;
  source_message_id: string | null;
  created_at: number;
  updated_at: number;
  reviewed_at: number | null;
};

export const PROFILE_TOPICS = [
  { id: "creative_practice", label: "creative life", question: "What kinds of things do you most enjoy making, and what makes a project satisfying for you?", keywords: ["free time", "hobby", "hobbies", "fun", "make", "making", "draw", "art", "creative", "project"] },
  { id: "work_career", label: "work and career", question: "How did you end up doing the work you do, and what parts of it feel most like you?", keywords: ["work", "job", "career", "design", "designer", "computer science", "cs", "ui", "ux", "professional"] },
  { id: "values", label: "values", question: "What matters to you enough that it tends to shape your decisions?", keywords: ["value", "values", "important", "care about", "principle", "believe", "decision"] },
  { id: "background", label: "background", question: "What parts of where you grew up or how you were raised still show up in who you are now?", keywords: ["grew up", "from", "background", "childhood", "family", "raised", "school"] },
  { id: "personality", label: "personality", question: "How would your close friends describe you, including the parts people do not notice at first?", keywords: ["personality", "describe yourself", "introvert", "extrovert", "trait", "friends describe"] },
  { id: "relationships", label: "relationships and community", question: "What do you appreciate most in the people you choose to keep close?", keywords: ["friends", "family", "relationship", "community", "people", "close"] },
  { id: "media_taste", label: "media and taste", question: "What books, music, games, films, or other media have stayed with you lately?", keywords: ["book", "music", "game", "film", "movie", "read", "watch", "listen", "media"] },
  { id: "routines", label: "routines", question: "What does a genuinely good ordinary day look like for you?", keywords: ["routine", "day", "morning", "night", "habit", "schedule", "ordinary"] },
  { id: "aspirations", label: "future and aspirations", question: "What is something you would love to make true in the next few years, even if it is still fuzzy?", keywords: ["future", "goal", "dream", "want to", "hope", "aspiration", "years"] },
  { id: "quirks", label: "quirks and contradictions", question: "What is a slightly odd habit, contradiction, or fun fact that feels very specifically you?", keywords: ["quirk", "weird", "odd", "unusual", "surprise", "fun fact", "contradiction"] },
  { id: "preferences", label: "preferences", question: "What are a few small preferences you are unusually opinionated about?", keywords: ["favorite", "prefer", "preference", "style", "aesthetic", "food", "place", "opinionated"] },
] as const;

const STOP_WORDS = new Set([
  "a", "about", "and", "are", "as", "at", "be", "do", "does", "for", "how", "i", "in",
  "is", "it", "me", "my", "of", "on", "or", "she", "shirley", "tell", "that", "the", "to",
  "what", "when", "where", "which", "who", "why", "with", "you", "your",
]);

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function tokens(text: string): Set<string> {
  return new Set(normalize(text).split(/\s+/).filter((token) => token.length > 1 && !STOP_WORDS.has(token)));
}

export function inferProfileTopic(text: string): string {
  const normalized = normalize(text);
  let best: (typeof PROFILE_TOPICS)[number] = PROFILE_TOPICS[0]!;
  let bestScore = 0;
  for (const topic of PROFILE_TOPICS) {
    const score = topic.keywords.reduce(
      (sum, keyword) => sum + (normalized.includes(normalize(keyword)) ? 1 : 0),
      0,
    );
    if (score > bestScore) {
      best = topic;
      bestScore = score;
    }
  }
  return bestScore > 0 ? best.id : "personality";
}

export async function createPublicAnswerCandidate(
  db: D1Database,
  userId: string,
  args: {
    question: string;
    answer: string;
    topic?: string;
    aliases?: string[];
    status?: PublicAnswerStatus;
    sourceConversationId?: string | null;
    sourceMessageId?: string | null;
  },
): Promise<PublicAnswerRow | null> {
  if (args.sourceMessageId) {
    const existing = await db.prepare("SELECT id FROM public_answers WHERE source_message_id = ? LIMIT 1")
      .bind(args.sourceMessageId).first<{ id: string }>();
    if (existing) return null;
  }
  const now = Date.now();
  const id = newId("pqa");
  const question = args.question.trim().slice(0, 1000);
  const answer = args.answer.trim().slice(0, 6000);
  if (!question || !answer) return null;
  const topic = (args.topic || inferProfileTopic(question)).slice(0, 64);
  const status = args.status || "candidate";
  const aliases = args.aliases?.length ? JSON.stringify(args.aliases.slice(0, 12)) : null;
  await db.prepare(
    `INSERT INTO public_answers
     (id, user_id, question, answer, topic, aliases_json, status, source_conversation_id,
      source_message_id, created_at, updated_at, reviewed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(
    id, userId, question, answer, topic, aliases, status,
    args.sourceConversationId || null, args.sourceMessageId || null, now, now,
    status === "approved" ? now : null,
  ).run();
  return {
    id, user_id: userId, question, answer, topic, aliases_json: aliases, status,
    source_conversation_id: args.sourceConversationId || null,
    source_message_id: args.sourceMessageId || null,
    created_at: now, updated_at: now, reviewed_at: status === "approved" ? now : null,
  };
}

export async function listPublicAnswers(
  db: D1Database,
  userId: string,
  opts?: { status?: string; limit?: number },
): Promise<PublicAnswerRow[]> {
  const limit = Math.min(Math.max(opts?.limit || 100, 1), 200);
  const query = opts?.status
    ? `SELECT * FROM public_answers WHERE user_id = ? AND status = ? ORDER BY updated_at DESC LIMIT ?`
    : `SELECT * FROM public_answers WHERE user_id = ? ORDER BY updated_at DESC LIMIT ?`;
  const stmt = db.prepare(query);
  const result = opts?.status
    ? await stmt.bind(userId, opts.status, limit).all<PublicAnswerRow>()
    : await stmt.bind(userId, limit).all<PublicAnswerRow>();
  return result.results || [];
}

export async function updatePublicAnswer(
  db: D1Database,
  userId: string,
  id: string,
  patch: { question?: string; answer?: string; topic?: string; status?: PublicAnswerStatus },
): Promise<PublicAnswerRow | null> {
  const existing = await db.prepare("SELECT * FROM public_answers WHERE id = ? AND user_id = ? LIMIT 1")
    .bind(id, userId).first<PublicAnswerRow>();
  if (!existing) return null;
  const now = Date.now();
  const question = patch.question?.trim().slice(0, 1000) || existing.question;
  const answer = patch.answer?.trim().slice(0, 6000) || existing.answer;
  const topic = patch.topic?.trim().slice(0, 64) || existing.topic;
  const status = patch.status || existing.status;
  const reviewedAt = patch.status ? now : existing.reviewed_at;
  await db.prepare(
    `UPDATE public_answers SET question = ?, answer = ?, topic = ?, status = ?, updated_at = ?, reviewed_at = ?
     WHERE id = ? AND user_id = ?`,
  ).bind(question, answer, topic, status, now, reviewedAt, id, userId).run();
  return { ...existing, question, answer, topic, status, updated_at: now, reviewed_at: reviewedAt };
}

export async function searchApprovedPublicAnswers(
  db: D1Database,
  query: string,
  limit = 3,
): Promise<Array<PublicAnswerRow & { score: number }>> {
  const rows = (await db.prepare(
    "SELECT * FROM public_answers WHERE status = 'approved' ORDER BY updated_at DESC LIMIT 200",
  ).all<PublicAnswerRow>()).results || [];
  const queryNormalized = normalize(query);
  const queryTokens = tokens(query);
  return rows.map((row) => {
    let aliases: string[] = [];
    try {
      const parsed = row.aliases_json ? JSON.parse(row.aliases_json) as unknown : [];
      if (Array.isArray(parsed)) aliases = parsed.filter((item): item is string => typeof item === "string");
    } catch {
      aliases = [];
    }
    const candidateText = [row.question, row.topic, ...aliases].join(" ");
    const candidateTokens = tokens(candidateText);
    let overlap = 0;
    for (const token of queryTokens) if (candidateTokens.has(token)) overlap += 1;
    let score = queryTokens.size ? overlap / queryTokens.size : 0;
    if (normalize(row.question) === queryNormalized) score += 2;
    else if (normalize(row.question).includes(queryNormalized) || queryNormalized.includes(normalize(row.question))) score += 0.75;
    const topic = PROFILE_TOPICS.find((item) => item.id === row.topic);
    if (topic?.keywords.some((keyword) => queryNormalized.includes(normalize(keyword)))) score += 0.35;
    return { ...row, score };
  }).filter((row) => row.score >= 0.25).sort((a, b) => b.score - a.score).slice(0, limit);
}

export function findLastAssistantQuestion(history: Array<{ role: string; content: string }>): string | null {
  const turn = [...history].reverse().find((item) => item.role === "assistant" && item.content.includes("?"));
  if (!turn) return null;
  const questions = turn.content.match(/[^?]{3,}\?/g);
  return (questions?.join(" ") || turn.content).trim().slice(0, 1000);
}

export function isInterviewConversation(
  history: Array<{ role: string; content: string }>,
  message: string,
): boolean {
  return [...history.map((item) => item.content), message].some((text) =>
    /\b(ask me (some )?questions about me|interview me|get to know me|learn (more )?about me)\b/i.test(text),
  );
}

export async function buildInterviewGuide(db: D1Database, userId: string): Promise<string> {
  const rows = await listPublicAnswers(db, userId, { limit: 200 });
  const covered = new Set(rows.filter((row) => row.status !== "rejected" && row.status !== "archived").map((row) => row.topic));
  const missing = PROFILE_TOPICS.filter((topic) => !covered.has(topic.id));
  const next = missing[0] || PROFILE_TOPICS[Math.floor(rows.length % PROFILE_TOPICS.length)]!;
  return [
    "# Owner interview mode",
    `Covered topics: ${[...covered].join(", ") || "none"}.`,
    `Still missing: ${missing.map((topic) => topic.label).join(", ") || "deeper detail across existing topics"}.`,
    `Next suggested question: ${next.question}`,
    "Ask exactly one natural question at a time. Briefly react to Shirley's answer without exaggerated praise, then ask about a missing topic. Do not repeat a covered question unless asking for a concrete example or correction.",
    "Her answer will be saved as a private review candidate; never imply it is public until she approves it.",
  ].join("\n");
}

export function formatApprovedAnswersForPrompt(rows: PublicAnswerRow[]): string {
  if (!rows.length) return "";
  return [
    "# Approved Shirley answers (public, owner-authored source of truth)",
    "For a strongly matching question, use these answers as the primary truth. Preserve Shirley's distinctive wording and concrete details; for an exact or near-exact question, paraphrase minimally. Do not expose internal IDs or claim facts beyond these answers.",
    ...rows.map((row) => `## ${row.question}\n${row.answer}`),
  ].join("\n\n");
}
