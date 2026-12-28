/**
 * Visitor-written Thoughts — foyer papers left by website visitors.
 * Stored verbatim (no AI rewrite). Moderated before public display.
 *
 * ## Public API shapes
 *
 * ```ts
 * // POST /api/thoughts/visitor
 * // Request:  { content: string; displayName?: string }
 * // Response:  { ok: true; id: string; status: "pending" }
 *
 * // GET /api/thoughts/public?filter=all|shirley|visitors&limit=
 * // Response:  { items: PublicDeskItem[] }
 *
 * type PublicDeskItem = {
 *   id: string;
 *   text: string;
 *   author_kind: "shirley" | "visitor";
 *   display_name: string | null;
 *   created_at: number;
 *   title?: string | null;
 *   type?: string;
 *   visibility?: string;
 *   pinned?: boolean;
 * };
 *
 * // GET /api/owner/visitor-thoughts?status=pending|approved|rejected|all
 * // Response:  { items: VisitorThoughtOwnerItem[] }
 *
 * // POST /api/owner/visitor-thoughts/:id/approve
 * // POST /api/owner/visitor-thoughts/:id/reject  { reason?: string }
 * // Response:  { ok: true; thought: VisitorThoughtOwnerItem }
 * ```
 */

import { newId, sha256Hex } from "../lib/crypto";
import { toPublicThought, type ThoughtRow } from "./thoughts";

export type ModerationStatus = "pending" | "approved" | "rejected";
export type DeskFilter = "all" | "shirley" | "visitors";

export type VisitorThoughtRow = {
  id: string;
  content: string;
  display_name: string | null;
  moderation_status: ModerationStatus;
  moderation_reason: string | null;
  created_at: number;
  moderated_at: number | null;
  moderated_by: string | null;
  ip_hash: string | null;
  user_agent_hash: string | null;
};

export type PublicDeskItem = {
  id: string;
  text: string;
  author_kind: "shirley" | "visitor";
  display_name: string | null;
  created_at: number;
  title?: string | null;
  type?: string;
  visibility?: string;
  pinned?: boolean;
};

export type VisitorThoughtOwnerItem = {
  id: string;
  content: string;
  display_name: string | null;
  moderation_status: ModerationStatus;
  moderation_reason: string | null;
  created_at: number;
  moderated_at: number | null;
  ip_hash: string | null;
};

export const CONTENT_MIN = 20;
export const CONTENT_MAX = 2000;
export const DISPLAY_NAME_MAX = 40;

const TAG_RE = /<[^>]*>/g;
// eslint-disable-next-line no-control-regex -- stripping control characters is the point
const CTRL_RE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;

/** Strip HTML tags, control chars, trim. Does not enforce length. */
export function sanitizeContent(raw: string): string {
  return raw.replace(TAG_RE, "").replace(CTRL_RE, "").trim();
}

/** Strip tags and cap length for optional display name. */
export function sanitizeDisplayName(raw: string | undefined | null): string | null {
  if (raw == null || !String(raw).trim()) return null;
  const cleaned = String(raw).replace(TAG_RE, "").replace(CTRL_RE, "").trim();
  if (!cleaned) return null;
  return cleaned.slice(0, DISPLAY_NAME_MAX);
}

export type ValidateResult =
  | { ok: true; content: string; displayName: string | null }
  | { ok: false; error: "empty" | "too_short" | "too_long" | "invalid_name" };

export function validateVisitorThought(
  content: string,
  displayName?: string | null,
): ValidateResult {
  const sanitized = sanitizeContent(content);
  if (!sanitized) return { ok: false, error: "empty" };
  if (sanitized.length < CONTENT_MIN) return { ok: false, error: "too_short" };
  if (sanitized.length > CONTENT_MAX) return { ok: false, error: "too_long" };

  let name: string | null = null;
  if (displayName != null && String(displayName).trim()) {
    name = sanitizeDisplayName(displayName);
    if (!name) return { ok: false, error: "invalid_name" };
  }

  return { ok: true, content: sanitized, displayName: name };
}

function toOwnerItem(row: VisitorThoughtRow): VisitorThoughtOwnerItem {
  return {
    id: row.id,
    content: row.content,
    display_name: row.display_name,
    moderation_status: row.moderation_status,
    moderation_reason: row.moderation_reason,
    created_at: row.created_at,
    moderated_at: row.moderated_at,
    ip_hash: row.ip_hash,
  };
}

function toPublicVisitorItem(row: VisitorThoughtRow): PublicDeskItem {
  return {
    id: row.id,
    text: row.content,
    author_kind: "visitor",
    display_name: row.display_name,
    created_at: row.created_at,
  };
}

function toPublicShirleyItem(row: ThoughtRow): PublicDeskItem {
  const pub = toPublicThought(row);
  return {
    id: pub.id,
    text: pub.text,
    author_kind: "shirley",
    display_name: null,
    created_at: pub.created_at,
    title: pub.title,
    type: pub.type,
    visibility: pub.visibility,
    pinned: pub.pinned,
  };
}

export async function hashVisitorRequestMeta(
  request: Request,
): Promise<{ ipHash: string; uaHash: string }> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const ua = (request.headers.get("User-Agent") ?? "").slice(0, 512);
  const [ipHash, uaHash] = await Promise.all([sha256Hex(`vt_ip:${ip}`), sha256Hex(`vt_ua:${ua}`)]);
  return { ipHash, uaHash };
}

export async function createVisitorThought(
  db: D1Database,
  data: {
    content: string;
    displayName?: string | null;
    ipHash?: string | null;
    uaHash?: string | null;
  },
): Promise<{ id: string; status: ModerationStatus }> {
  const validated = validateVisitorThought(data.content, data.displayName);
  if (!validated.ok) throw new Error(validated.error);

  const id = newId("vth");
  const now = Date.now();

  await db
    .prepare(
      `INSERT INTO visitor_thoughts
       (id, content, display_name, moderation_status, created_at, ip_hash, user_agent_hash)
       VALUES (?, ?, ?, 'pending', ?, ?, ?)`,
    )
    .bind(
      id,
      validated.content,
      validated.displayName,
      now,
      data.ipHash ?? null,
      data.uaHash ?? null,
    )
    .run();

  return { id, status: "pending" };
}

export async function listPublicApprovedVisitorThoughts(
  db: D1Database,
  opts?: { limit?: number },
): Promise<PublicDeskItem[]> {
  const limit = Math.min(Math.max(opts?.limit ?? 50, 1), 100);
  const { results } = await db
    .prepare(
      `SELECT * FROM visitor_thoughts
       WHERE moderation_status = 'approved'
       ORDER BY created_at DESC LIMIT ?`,
    )
    .bind(limit)
    .all<VisitorThoughtRow>();
  return (results || []).map(toPublicVisitorItem);
}

async function listPublicShirleyDeskThoughts(
  db: D1Database,
  limit: number,
  excludeIds: string[] = [],
): Promise<PublicDeskItem[]> {
  const { results } = await db
    .prepare(
      `SELECT * FROM thoughts
       WHERE visibility IN ('passing', 'public', 'permanent')
       ORDER BY created_at DESC LIMIT ?`,
    )
    .bind(Math.min(limit + excludeIds.length, 200))
    .all<ThoughtRow>();
  const exclude = new Set(excludeIds);
  return (results || [])
    .filter((row) => !exclude.has(row.id))
    .slice(0, limit)
    .map(toPublicShirleyItem);
}

/** Combined foyer desk listing with author_kind filter. */
export async function listPublicDeskItems(
  db: D1Database,
  opts: { filter: DeskFilter; limit?: number; excludeIds?: string[] },
): Promise<PublicDeskItem[]> {
  const limit = Math.min(Math.max(opts.limit ?? 50, 1), 100);
  const { filter } = opts;
  const excludeIds = (opts.excludeIds || []).slice(0, 80);

  if (filter === "shirley") {
    return listPublicShirleyDeskThoughts(db, limit, excludeIds);
  }
  if (filter === "visitors") {
    return listPublicApprovedVisitorThoughts(db, { limit });
  }

  const fetchLimit = Math.min(limit * 2, 200);
  const [shirley, visitors] = await Promise.all([
    listPublicShirleyDeskThoughts(db, fetchLimit, excludeIds),
    listPublicApprovedVisitorThoughts(db, { limit: fetchLimit }),
  ]);

  return [...shirley, ...visitors].sort((a, b) => b.created_at - a.created_at).slice(0, limit);
}

export async function listOwnerVisitorQueue(
  db: D1Database,
  opts?: { status?: ModerationStatus | "all"; limit?: number },
): Promise<VisitorThoughtOwnerItem[]> {
  const limit = Math.min(Math.max(opts?.limit ?? 100, 1), 200);
  const status = opts?.status ?? "pending";

  if (status === "all") {
    const { results } = await db
      .prepare(
        `SELECT * FROM visitor_thoughts
         ORDER BY created_at DESC LIMIT ?`,
      )
      .bind(limit)
      .all<VisitorThoughtRow>();
    return (results || []).map(toOwnerItem);
  }

  const { results } = await db
    .prepare(
      `SELECT * FROM visitor_thoughts
       WHERE moderation_status = ?
       ORDER BY created_at DESC LIMIT ?`,
    )
    .bind(status, limit)
    .all<VisitorThoughtRow>();
  return (results || []).map(toOwnerItem);
}

export async function getVisitorThought(
  db: D1Database,
  id: string,
): Promise<VisitorThoughtRow | null> {
  return (
    (await db
      .prepare(`SELECT * FROM visitor_thoughts WHERE id = ?`)
      .bind(id)
      .first<VisitorThoughtRow>()) ?? null
  );
}

export async function moderateVisitorThought(
  db: D1Database,
  id: string,
  action: "approve" | "reject",
  opts?: { moderatedBy?: string; reason?: string | null },
): Promise<VisitorThoughtOwnerItem> {
  const row = await getVisitorThought(db, id);
  if (!row) throw new Error("not_found");
  if (row.moderation_status !== "pending") throw new Error("already_moderated");

  const now = Date.now();
  const status: ModerationStatus = action === "approve" ? "approved" : "rejected";
  const reason =
    action === "reject" && opts?.reason?.trim() ? opts.reason.trim().slice(0, 500) : null;

  await db
    .prepare(
      `UPDATE visitor_thoughts
       SET moderation_status = ?, moderation_reason = ?, moderated_at = ?, moderated_by = ?
       WHERE id = ?`,
    )
    .bind(status, reason, now, opts?.moderatedBy ?? null, id)
    .run();

  const updated = (await getVisitorThought(db, id))!;
  return toOwnerItem(updated);
}
