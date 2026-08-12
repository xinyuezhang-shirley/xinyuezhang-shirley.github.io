/**
 * Bearer-token Thoughts API for Siri Shortcuts / personal automation.
 * Private by default. Never exposes tokens or private note bodies in logs.
 */

import { ensureOwnerUser } from "../lib/auth";
import { allowRequest } from "../lib/rateLimit";
import {
  createThought,
  getThought,
  listOwnerThoughts,
  updateThought,
  type ThoughtRow,
  type ThoughtVisibility,
} from "./thoughts";

export type SiriApiEnv = {
  DB: D1Database;
  ALLOWED_ORIGIN: string;
  THOUGHTS_API_TOKEN?: string;
  THOUGHTS_API_TOKENS?: string;
  OWNER_PASSWORD_HASH?: string;
};

type JsonFn = (
  body: unknown,
  status: number,
  origin: string | null,
  allowed: string,
  extraHeaders?: HeadersInit,
) => Response;

const MAX_CONTENT = 10_000;
const INTAKE_SOURCES = new Set(["siri", "website", "chat", "import"]);
const API_VIS = new Set(["private", "public"]);

function apiError(
  json: JsonFn,
  origin: string | null,
  allowed: string,
  status: number,
  code: string,
  message: string,
): Response {
  return json(
    { success: false, error: { code, message } },
    status,
    origin,
    allowed,
    { "Cache-Control": "no-store" },
  );
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

function configuredTokens(env: SiriApiEnv): string[] {
  const multi = (env.THOUGHTS_API_TOKENS || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  const single = (env.THOUGHTS_API_TOKEN || "").trim();
  const tokens = [...multi];
  if (single && !tokens.includes(single)) tokens.push(single);
  return tokens;
}

function extractBearer(request: Request): string | null {
  const header = request.headers.get("Authorization") || "";
  const m = header.match(/^Bearer\s+(\S+)\s*$/i);
  return m?.[1] || null;
}

function requireBearer(
  env: SiriApiEnv,
  request: Request,
  json: JsonFn,
  origin: string | null,
): Response | null {
  const tokens = configuredTokens(env);
  if (!tokens.length) {
    return apiError(
      json,
      origin,
      env.ALLOWED_ORIGIN,
      503,
      "NOT_CONFIGURED",
      "Thoughts API token is not configured.",
    );
  }
  const presented = extractBearer(request);
  if (!presented) {
    return apiError(
      json,
      origin,
      env.ALLOWED_ORIGIN,
      401,
      "UNAUTHORIZED",
      "Missing or invalid credentials.",
    );
  }
  const ok = tokens.some((t) => timingSafeEqual(t, presented));
  if (!ok) {
    return apiError(
      json,
      origin,
      env.ALLOWED_ORIGIN,
      401,
      "UNAUTHORIZED",
      "Missing or invalid credentials.",
    );
  }
  return null;
}

function rowToApiThought(row: ThoughtRow) {
  const content = row.edited_text || row.text;
  const visibility = row.visibility === "public" || row.visibility === "permanent"
    ? "public"
    : "private";
  const source =
    row.intake_source && INTAKE_SOURCES.has(row.intake_source)
      ? row.intake_source
      : "website";
  return {
    id: row.id,
    content,
    visibility,
    source,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
    archived: row.visibility === "archived" || row.archived_at != null,
  };
}

function mapApiVisibility(v: string | undefined): ThoughtVisibility {
  if (v === "public") return "public";
  return "private";
}

function parseCreatedAt(raw: unknown): number | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const ms = Date.parse(raw);
  if (!Number.isFinite(ms)) return null;
  // Reject far-future / ancient timestamps
  const now = Date.now();
  if (ms < now - 3650 * 86_400_000 || ms > now + 86_400_000) return null;
  return ms;
}

export async function handleSiriThoughtsApi(
  request: Request,
  env: SiriApiEnv,
  json: JsonFn,
  pathname: string,
): Promise<Response | null> {
  const origin = request.headers.get("Origin");
  const allowed = env.ALLOWED_ORIGIN;

  const isCollection = pathname === "/api/thoughts";
  const itemMatch = pathname.match(/^\/api\/thoughts\/([^/]+)$/);
  if (!isCollection && !itemMatch) return null;
  if (itemMatch?.[1] === "public" || itemMatch?.[1] === "encounter") return null;

  const authErr = requireBearer(env, request, json, origin);
  if (authErr) return authErr;

  if (!(await allowRequest(env, request, { prefix: "thapi", max: 60, windowMs: 60_000 }))) {
    return apiError(json, origin, allowed, 429, "RATE_LIMIT", "Too many requests. Try again shortly.");
  }

  const owner = await ensureOwnerUser(env);
  if (!owner) {
    return apiError(
      json,
      origin,
      allowed,
      503,
      "NOT_CONFIGURED",
      "Owner account is not available.",
    );
  }

  if (isCollection && request.method === "POST") {
    let body: {
      content?: unknown;
      visibility?: unknown;
      source?: unknown;
      createdAt?: unknown;
    } = {};
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return apiError(json, origin, allowed, 400, "INVALID_REQUEST", "Invalid JSON body.");
    }

    if (typeof body.content !== "string") {
      return apiError(json, origin, allowed, 400, "INVALID_REQUEST", "Content is required.");
    }
    const content = body.content.trim();
    if (!content) {
      return apiError(json, origin, allowed, 400, "INVALID_REQUEST", "Content is required.");
    }
    if (content.length > MAX_CONTENT) {
      return apiError(
        json,
        origin,
        allowed,
        400,
        "INVALID_REQUEST",
        `Content exceeds ${MAX_CONTENT} characters.`,
      );
    }

    const visibilityRaw =
      typeof body.visibility === "string" ? body.visibility.trim().toLowerCase() : "private";
    if (!API_VIS.has(visibilityRaw)) {
      return apiError(
        json,
        origin,
        allowed,
        400,
        "INVALID_REQUEST",
        'visibility must be "private" or "public".',
      );
    }

    const sourceRaw =
      typeof body.source === "string" ? body.source.trim().toLowerCase() : "siri";
    if (!INTAKE_SOURCES.has(sourceRaw)) {
      return apiError(
        json,
        origin,
        allowed,
        400,
        "INVALID_REQUEST",
        "source must be siri, website, chat, or import.",
      );
    }

    const createdAt = parseCreatedAt(body.createdAt);

    try {
      const row = await createThought(env.DB, owner.id, {
        text: content.slice(0, MAX_CONTENT),
        visibility: mapApiVisibility(visibilityRaw),
        intakeSource: sourceRaw,
        createdAt: createdAt ?? undefined,
      });
      const thought = rowToApiThought(row);
      return json(
        {
          success: true,
          message: "Thought saved.",
          thought,
        },
        200,
        origin,
        allowed,
        { "Cache-Control": "no-store" },
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "create_failed";
      console.error(JSON.stringify({ event: "thoughts_api_create_failed", code: msg.slice(0, 80) }));
      return apiError(json, origin, allowed, 500, "SERVER_ERROR", "Could not save thought.");
    }
  }

  if (isCollection && request.method === "GET") {
    const url = new URL(request.url);
    const visibility = url.searchParams.get("visibility");
    const source = url.searchParams.get("source");
    const archivedParam = url.searchParams.get("archived");
    const limitRaw = Number(url.searchParams.get("limit") || "50");
    const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(limitRaw, 1), 100) : 50;
    const cursor = url.searchParams.get("cursor");
    const cursorMs = cursor ? Number(cursor) : null;

    if (visibility && !API_VIS.has(visibility)) {
      return apiError(
        json,
        origin,
        allowed,
        400,
        "INVALID_REQUEST",
        'visibility must be "private" or "public".',
      );
    }
    if (source && !INTAKE_SOURCES.has(source)) {
      return apiError(
        json,
        origin,
        allowed,
        400,
        "INVALID_REQUEST",
        "source must be siri, website, chat, or import.",
      );
    }

    // Over-fetch then filter — archive list is owner-scoped and small for personal use.
    const rows = await listOwnerThoughts(env.DB, owner.id, {
      visibility: "all",
      limit: 200,
      offset: 0,
    });

    let filtered = rows.filter((r) => {
      const isArchived = r.visibility === "archived" || r.archived_at != null;
      if (archivedParam === "true" && !isArchived) return false;
      if (archivedParam === "false" && isArchived) return false;
      if (visibility === "public") {
        if (!(r.visibility === "public" || r.visibility === "permanent")) return false;
      }
      if (visibility === "private") {
        if (r.visibility === "public" || r.visibility === "permanent") return false;
      }
      if (source && (r.intake_source || "website") !== source) return false;
      if (cursorMs && Number.isFinite(cursorMs) && r.created_at >= cursorMs) return false;
      return true;
    });

    filtered = filtered
      .sort((a, b) => b.created_at - a.created_at)
      .slice(0, limit);

    const nextCursor =
      filtered.length === limit
        ? String(filtered[filtered.length - 1]!.created_at)
        : null;

    return json(
      {
        success: true,
        thoughts: filtered.map(rowToApiThought),
        nextCursor,
      },
      200,
      origin,
      allowed,
      { "Cache-Control": "no-store" },
    );
  }

  if (itemMatch && (request.method === "PATCH" || request.method === "DELETE")) {
    const id = decodeURIComponent(itemMatch[1]!);
    const existing = await getThought(env.DB, owner.id, id);
    if (!existing) {
      return apiError(json, origin, allowed, 404, "NOT_FOUND", "Thought not found.");
    }

    if (request.method === "DELETE") {
      const thought = await updateThought(env.DB, owner.id, id, {
        visibility: "archived",
      });
      return json(
        {
          success: true,
          message: "Thought archived.",
          thought: rowToApiThought(thought),
        },
        200,
        origin,
        allowed,
        { "Cache-Control": "no-store" },
      );
    }

    let body: {
      content?: unknown;
      visibility?: unknown;
      archived?: unknown;
    } = {};
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return apiError(json, origin, allowed, 400, "INVALID_REQUEST", "Invalid JSON body.");
    }

    const patch: {
      text?: string;
      visibility?: ThoughtVisibility;
    } = {};

    if (body.content !== undefined) {
      if (typeof body.content !== "string") {
        return apiError(json, origin, allowed, 400, "INVALID_REQUEST", "Content is required.");
      }
      const content = body.content.trim();
      if (!content) {
        return apiError(json, origin, allowed, 400, "INVALID_REQUEST", "Content is required.");
      }
      if (content.length > MAX_CONTENT) {
        return apiError(
          json,
          origin,
          allowed,
          400,
          "INVALID_REQUEST",
          `Content exceeds ${MAX_CONTENT} characters.`,
        );
      }
      patch.text = content;
    }

    if (body.visibility !== undefined) {
      if (typeof body.visibility !== "string" || !API_VIS.has(body.visibility)) {
        return apiError(
          json,
          origin,
          allowed,
          400,
          "INVALID_REQUEST",
          'visibility must be "private" or "public".',
        );
      }
      patch.visibility = mapApiVisibility(body.visibility);
    }

    if (body.archived === true) {
      patch.visibility = "archived";
    } else if (body.archived === false && existing.visibility === "archived") {
      patch.visibility = "private";
    }

    if (!patch.text && !patch.visibility) {
      return apiError(json, origin, allowed, 400, "INVALID_REQUEST", "No valid fields to update.");
    }

    try {
      const thought = await updateThought(env.DB, owner.id, id, patch);
      return json(
        { success: true, message: "Thought updated.", thought: rowToApiThought(thought) },
        200,
        origin,
        allowed,
        { "Cache-Control": "no-store" },
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "update_failed";
      console.error(JSON.stringify({ event: "thoughts_api_update_failed", code: msg.slice(0, 80) }));
      return apiError(json, origin, allowed, 500, "SERVER_ERROR", "Could not update thought.");
    }
  }

  return apiError(json, origin, allowed, 405, "METHOD_NOT_ALLOWED", "Method not allowed.");
}
