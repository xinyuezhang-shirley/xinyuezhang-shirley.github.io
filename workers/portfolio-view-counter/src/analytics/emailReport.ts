/** Rich portfolio activity email summaries (every N human views or meaningful sessions). */

import { newId } from "../lib/crypto";
import { buildDigestPayload, generateDigestNarrative } from "./digest";
import { createFromDigestSignals } from "./observations";
import {
  buildConversationInsights,
  formatConversationInsights,
} from "./conversationInsights";
import { formatLearningDigest, listLearningInbox } from "../owner/learning";
import { createAssistantNotification } from "../owner/assistant";

type StatsRow = { total: number; last_notified: number };

export type EmailEnv = {
  DB: D1Database;
  RESEND_API_KEY: string;
  EMAIL_TO: string;
  EMAIL_FROM: string;
  OPENAI_API_KEY?: string;
  OPENAI_MODEL?: string;
};

type DigestSettings = {
  email_every_n_views: number;
  email_mode: string;
  digest_mode: string | null;
  last_digest_at: number | null;
  digest_min_meaningful_sessions: number | null;
};

async function loadDigestSettings(db: D1Database): Promise<DigestSettings> {
  try {
    const row = await db
      .prepare(
        `SELECT email_every_n_views, email_mode, digest_mode, last_digest_at, digest_min_meaningful_sessions
         FROM analytics_settings WHERE id = 1`,
      )
      .first<DigestSettings>();
    if (row) return row;
  } catch {
    /* columns may not exist pre-migration */
  }
  const legacy = await db
    .prepare("SELECT email_every_n_views, email_mode FROM analytics_settings WHERE id = 1")
    .first<{ email_every_n_views: number; email_mode: string }>();
  return {
    email_every_n_views: legacy?.email_every_n_views ?? 5,
    email_mode: legacy?.email_mode ?? "every_n_views",
    digest_mode: null,
    last_digest_at: null,
    digest_min_meaningful_sessions: null,
  };
}

function resolveMode(settings: DigestSettings): string {
  return settings.digest_mode || settings.email_mode || "every_n_views";
}

async function buildSummarySnapshot(db: D1Database): Promise<Record<string, unknown>> {
  const since = Date.now() - 7 * 86_400_000;
  const totals = await db
    .prepare(
      `SELECT
         COALESCE(SUM(human_views),0) as views,
         COALESCE(SUM(human_sessions),0) as sessions,
         COALESCE(SUM(chat_messages),0) as chat_messages,
         COALESCE(SUM(model_requests),0) as model_requests,
         COALESCE(SUM(input_tokens + output_tokens),0) as tokens,
         COALESCE(SUM(estimated_cost_usd),0) as cost
       FROM analytics_daily_totals
       WHERE day >= ?`,
    )
    .bind(new Date(since).toISOString().slice(0, 10))
    .first<{
      views: number;
      sessions: number;
      chat_messages: number;
      model_requests: number;
      tokens: number;
      cost: number;
    }>();

  const topPage = await db
    .prepare(
      `SELECT page_path, SUM(views) as v FROM analytics_daily_pages
       WHERE day >= ? GROUP BY page_path ORDER BY v DESC LIMIT 1`,
    )
    .bind(new Date(since).toISOString().slice(0, 10))
    .first<{ page_path: string; v: number }>();

  const topSource = await db
    .prepare(
      `SELECT acquisition, SUM(views) as v FROM analytics_daily_sources
       WHERE day >= ? GROUP BY acquisition ORDER BY v DESC LIMIT 1`,
    )
    .bind(new Date(since).toISOString().slice(0, 10))
    .first<{ acquisition: string; v: number }>();

  const topLoc = await db
    .prepare(
      `SELECT country, region, SUM(views) as v FROM analytics_daily_locations
       WHERE day >= ? AND country != '' GROUP BY country, region ORDER BY v DESC LIMIT 3`,
    )
    .bind(new Date(since).toISOString().slice(0, 10))
    .all<{ country: string; region: string; v: number }>();

  return {
    weekViews: totals?.views ?? 0,
    weekSessions: totals?.sessions ?? 0,
    chatMessages: totals?.chat_messages ?? 0,
    modelRequests: totals?.model_requests ?? 0,
    tokens: totals?.tokens ?? 0,
    estimatedCost: totals?.cost ?? 0,
    topPage: topPage?.page_path ?? "(none yet)",
    topSource: topSource?.acquisition ?? "Direct",
    locations: (topLoc.results || [])
      .filter((r) => r.v >= 2)
      .map((r) => [r.region, r.country].filter(Boolean).join(", ") || r.country),
  };
}

function formatLegacyEmail(
  threshold: number,
  snap: Record<string, unknown>,
): { subject: string; text: string } {
  const locs = Array.isArray(snap.locations) ? (snap.locations as string[]).join("; ") : "n/a";
  const cost =
    typeof snap.estimatedCost === "number" ? snap.estimatedCost.toFixed(4) : "0";
  const text = `Portfolio activity summary

Reached ${threshold} estimated human sessions (threshold report).

Recent week (approx):
- Views: ${snap.weekViews}
- Sessions: ${snap.weekSessions}
- Most viewed page: ${snap.topPage}
- Top source: ${snap.topSource}
- Locations (min 2 views): ${locs || "n/a"}
- Chatbot messages: ${snap.chatMessages}
- GPT requests: ${snap.modelRequests}
- Tokens: ${snap.tokens}
- Estimated chatbot cost: $${cost}

Open owner Insights on the site for details.
Location is approximate (edge metadata). Costs are local estimates, not invoices.
`.trim();

  return {
    subject: `Portfolio activity — ${threshold} visits`,
    text,
  };
}

async function sendEmail(
  env: EmailEnv,
  subject: string,
  text: string,
): Promise<void> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: [env.EMAIL_TO],
      subject,
      text,
    }),
  });
  if (!res.ok) throw new Error(`resend_${res.status}`);
}

async function trySendDigestEmail(env: EmailEnv, triggerType: string): Promise<boolean> {
  const windowMs = 7 * 86_400_000;
  let payload;
  try {
    payload = await buildDigestPayload(env.DB, windowMs);
  } catch {
    return false;
  }

  const narrative = await generateDigestNarrative(payload, {
    apiKey: env.OPENAI_API_KEY || "",
    model: env.OPENAI_MODEL,
  });
  const conversationSection = formatConversationInsights(
    await buildConversationInsights(env.DB, payload.windowStart),
  );
  const learningSection = await formatLearningDigest(env.DB);

  try {
    await createFromDigestSignals(env.DB, payload.signals);
  } catch {
    /* non-fatal */
  }

  const subject = payload.smallSample
    ? "Portfolio digest (early sample)"
    : `Portfolio digest — ${payload.meaningfulSessionCount} meaningful visits`;

  await sendEmail(env, subject, `${narrative}\n\n---\n\n${conversationSection}\n\n---\n\n${learningSection}`);

  // The same curated review signal appears in LumiPet's shared inbox, without another LLM call.
  try {
    const owner = await env.DB.prepare("SELECT id FROM users WHERE username = 'shirley' LIMIT 1")
      .first<{ id: string }>();
    if (owner) {
      const items = await listLearningInbox(env.DB, owner.id, 8);
      const recent = await env.DB.prepare(
        `SELECT id FROM assistant_notifications
         WHERE user_id = ? AND source = 'ask_shirley_learning' AND created_at >= ? LIMIT 1`,
      ).bind(owner.id, Date.now() - 24 * 60 * 60_000).first();
      if (items.length && !recent) {
        await createAssistantNotification(env.DB, owner.id, {
          source: "ask_shirley_learning",
          title: `${items.length} things Ask Shirley wants you to review`,
          body: String((items[0] as Record<string, unknown>).summary || "A correction or knowledge gap is waiting."),
          actionUrl: "https://shirleyxzhang.com/ask-shirley",
          priority: items.some((item) => (item as Record<string, unknown>).label === "wrong_fact") ? "high" : "normal",
        });
      }
    }
  } catch {
    console.error("learning_notification_failed");
  }

  const reportId = newId("emr");
  const now = Date.now();
  await env.DB.prepare(
    `INSERT INTO email_report_history
     (id, trigger_type, period_start, period_end, view_threshold, delivery_status, sent_at, summary_json, created_at)
     VALUES (?, ?, ?, ?, NULL, 'sent', ?, ?, ?)`,
  )
    .bind(
      reportId,
      triggerType,
      payload.windowStart,
      payload.windowEnd,
      now,
      JSON.stringify({
        meaningfulSessionCount: payload.meaningfulSessionCount,
        signalCount: payload.signals.length,
        smallSample: payload.smallSample,
      }),
      now,
    )
    .run();

  try {
    await env.DB.prepare(
      "UPDATE analytics_settings SET last_digest_at = ?, updated_at = ? WHERE id = 1",
    )
      .bind(now, now)
      .run();
  } catch {
    /* column may not exist */
  }

  return true;
}

/** Check meaningful-session threshold (also callable after session_ended ingest). */
export async function maybeSendMeaningfulSessionsDigest(env: EmailEnv): Promise<void> {
  const settings = await loadDigestSettings(env.DB);
  const mode = resolveMode(settings);
  if (mode !== "meaningful_sessions") return;

  const minSessions = settings.digest_min_meaningful_sessions ?? 3;
  const lastDigest = settings.last_digest_at ?? 0;
  const windowMs = Math.max(86_400_000, Date.now() - lastDigest);

  let payload;
  try {
    payload = await buildDigestPayload(env.DB, windowMs);
  } catch {
    return;
  }

  if (payload.meaningfulSessionCount < minSessions) return;

  const now = Date.now();
  const claim = await env.DB.prepare(
    "UPDATE analytics_settings SET last_digest_at = ?, updated_at = ? WHERE id = 1 AND COALESCE(last_digest_at, 0) = ?",
  )
    .bind(now, now, lastDigest)
    .run()
    .catch(() => null);

  if (!claim?.meta.changes) return;

  try {
    await trySendDigestEmail(env, "meaningful_sessions");
  } catch (err) {
    await env.DB.prepare(
      "UPDATE analytics_settings SET last_digest_at = ? WHERE id = 1",
    )
      .bind(lastDigest)
      .run()
      .catch(() => {});
    console.error("meaningful_digest_failed");
    throw err;
  }
}

/**
 * Called after a human session/view increment.
 * Uses visit_stats atomic claim (same pattern as before) with richer body.
 */
export async function maybeSendThresholdEmail(
  env: EmailEnv,
  incremented: StatsRow,
): Promise<void> {
  const settings = await loadDigestSettings(env.DB);
  const mode = resolveMode(settings);
  const everyN = settings.email_every_n_views ?? 5;

  if (mode === "no_emails" || everyN <= 0) return;

  if (mode === "meaningful_sessions") {
    await maybeSendMeaningfulSessionsDigest(env);
    return;
  }

  const threshold = Math.floor(incremented.total / everyN) * everyN;
  if (threshold <= 0 || threshold <= incremented.last_notified) return;

  const claim = await env.DB.prepare(
    "UPDATE visit_stats SET last_notified = ? WHERE id = 1 AND last_notified < ?",
  )
    .bind(threshold, threshold)
    .run();

  if (!claim.meta.changes) return;

  const reportId = newId("emr");
  const now = Date.now();
  let snap: Record<string, unknown> = {};
  let digestSent = false;

  try {
    digestSent = await trySendDigestEmail(env, "every_n_views");
  } catch {
    digestSent = false;
  }

  if (!digestSent) {
    try {
      snap = await buildSummarySnapshot(env.DB);
    } catch {
      snap = {};
    }
    const { subject, text } = formatLegacyEmail(threshold, snap);
    const conversationSection = formatConversationInsights(
      await buildConversationInsights(env.DB, now - 7 * 86_400_000),
    );
    const learningSection = await formatLearningDigest(env.DB);

    try {
      await sendEmail(env, subject, `${text}\n\n---\n\n${conversationSection}\n\n---\n\n${learningSection}`);
      await env.DB.prepare(
        `INSERT INTO email_report_history
         (id, trigger_type, period_start, period_end, view_threshold, delivery_status, sent_at, summary_json, created_at)
         VALUES (?, 'every_n_views', NULL, ?, ?, 'sent', ?, ?, ?)`,
      )
        .bind(reportId, now, threshold, now, JSON.stringify(snap), now)
        .run();
    } catch (err) {
      await env.DB.prepare(
        "UPDATE visit_stats SET last_notified = ? WHERE id = 1 AND last_notified = ?",
      )
        .bind(incremented.last_notified, threshold)
        .run();
      await env.DB.prepare(
        `INSERT INTO email_report_history
         (id, trigger_type, period_start, period_end, view_threshold, delivery_status, sent_at, summary_json, created_at)
         VALUES (?, 'every_n_views', NULL, ?, ?, 'failed', NULL, ?, ?)`,
      )
        .bind(reportId, now, threshold, JSON.stringify({ error: "delivery_failed" }), now)
        .run();
      console.error("threshold_email_failed");
      throw err;
    }
  }
}
