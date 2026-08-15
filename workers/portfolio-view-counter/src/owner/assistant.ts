/** Owner-private shared inbox and task store for Ask Shirley device clients. */

import { newId } from "../lib/crypto";

export type AssistantNotificationInput = {
  source: string;
  title: string;
  body: string;
  actionUrl?: string | null;
  actions?: Array<{ id: string; label: string; requiresConfirmation?: boolean }>;
  priority?: "low" | "normal" | "high" | "urgent";
  occurredAt?: number;
};

export async function createAssistantNotification(db: D1Database, userId: string, input: AssistantNotificationInput) {
  const now = Date.now();
  const row = {
    id: newId("notice"),
    user_id: userId,
    source: input.source.trim().slice(0, 64),
    title: input.title.trim().slice(0, 200),
    body: input.body.trim().slice(0, 2000),
    action_url: input.actionUrl?.trim().slice(0, 1000) || null,
    actions_json: input.actions?.length ? JSON.stringify(input.actions.slice(0, 6)) : null,
    priority: input.priority || "normal",
    status: "unread",
    occurred_at: input.occurredAt || now,
    created_at: now,
    read_at: null as number | null,
  };
  await db.prepare(
    `INSERT INTO assistant_notifications
     (id,user_id,source,title,body,action_url,actions_json,priority,status,occurred_at,created_at,read_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,NULL)`,
  ).bind(row.id,row.user_id,row.source,row.title,row.body,row.action_url,row.actions_json,row.priority,row.status,row.occurred_at,row.created_at).run();
  return row;
}

export async function listAssistantNotifications(db: D1Database, userId: string, status = "unread", limit = 50) {
  return (await db.prepare(
    `SELECT * FROM assistant_notifications WHERE user_id = ? AND status = ?
     ORDER BY CASE priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 ELSE 2 END, occurred_at DESC LIMIT ?`,
  ).bind(userId, status, Math.min(Math.max(limit, 1), 100)).all()).results ?? [];
}

export async function markAssistantNotification(db: D1Database, userId: string, id: string, status: "read" | "dismissed") {
  const result = await db.prepare(
    "UPDATE assistant_notifications SET status = ?, read_at = ? WHERE id = ? AND user_id = ?",
  ).bind(status, Date.now(), id, userId).run();
  return (result.meta.changes ?? 0) > 0;
}

export async function createAssistantTask(db: D1Database, userId: string, input: { title: string; notes?: string; source?: string; dueAt?: number | null }) {
  const now = Date.now();
  const row = { id: newId("task"), user_id: userId, title: input.title.trim().slice(0, 300), notes: input.notes?.trim().slice(0, 4000) || null, source: input.source?.slice(0, 64) || "ask_shirley", due_at: input.dueAt || null, status: "open", created_at: now, updated_at: now, completed_at: null as number | null };
  await db.prepare(
    `INSERT INTO assistant_tasks (id,user_id,title,notes,source,due_at,status,created_at,updated_at,completed_at)
     VALUES (?,?,?,?,?,?,'open',?,?,NULL)`,
  ).bind(row.id,row.user_id,row.title,row.notes,row.source,row.due_at,row.created_at,row.updated_at).run();
  return row;
}

export async function listAssistantTasks(db: D1Database, userId: string, status = "open", limit = 100) {
  return (await db.prepare(
    "SELECT * FROM assistant_tasks WHERE user_id = ? AND status = ? ORDER BY due_at IS NULL, due_at, created_at DESC LIMIT ?",
  ).bind(userId, status, Math.min(Math.max(limit, 1), 100)).all()).results ?? [];
}

export async function updateAssistantTask(db: D1Database, userId: string, id: string, patch: { status?: "open" | "completed" | "dismissed"; title?: string; notes?: string; dueAt?: number | null }) {
  const existing = await db.prepare("SELECT * FROM assistant_tasks WHERE id = ? AND user_id = ?").bind(id,userId).first<Record<string, unknown>>();
  if (!existing) return null;
  const status = patch.status || String(existing.status);
  await db.prepare(
    "UPDATE assistant_tasks SET title=?,notes=?,due_at=?,status=?,updated_at=?,completed_at=? WHERE id=? AND user_id=?",
  ).bind(patch.title?.trim().slice(0,300) ?? existing.title, patch.notes?.trim().slice(0,4000) ?? existing.notes, patch.dueAt === undefined ? existing.due_at : patch.dueAt, status, Date.now(), status === "completed" ? Date.now() : null, id, userId).run();
  return db.prepare("SELECT * FROM assistant_tasks WHERE id = ? AND user_id = ?").bind(id,userId).first();
}
