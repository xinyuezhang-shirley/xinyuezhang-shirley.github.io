/**
 * Owner observations derived from digest signals.
 * Suggestions only — never an authorization to rewrite production content.
 */

import { newId } from "../lib/crypto";
import {
  OBSERVATION_TYPES,
  type InterestSignal,
  type ObservationType,
} from "./sessionAggregate";

export type SiteObservation = {
  id: string;
  type: string;
  observation: string;
  supporting_metrics: string | null;
  confidence: number | null;
  status: string;
  created_at: number;
};

const TYPE_SET = new Set<string>(OBSERVATION_TYPES);

export function normalizeObservationType(type: string): ObservationType {
  if (TYPE_SET.has(type)) return type as ObservationType;
  // Legacy → canonical
  switch (type) {
    case "HIGH_INTEREST_PAGE":
    case "DEEP_PROJECT_ENGAGEMENT":
    case "BROAD_EXPLORATION":
    case "EXPLORED_THOUGHTS":
    case "RESUME_INTEREST":
    case "CHAT_ENGAGED":
    case "DREAM_ATLAS_ENGAGEMENT":
      return "HIGH_INTEREST";
    case "QUICK_ABANDON":
      return "LOW_ENGAGEMENT";
    case "ASKED_MULTIPLE_QUESTIONS":
      return "COMMON_QUESTION";
    default:
      return "SITE_SUGGESTION";
  }
}

export async function createFromDigestSignals(
  db: D1Database,
  signals: InterestSignal[],
): Promise<number> {
  let created = 0;
  const now = Date.now();

  let openKeys = new Set<string>();
  try {
    const existing = await db
      .prepare(
        `SELECT type, observation FROM site_observations
         WHERE status = 'open' ORDER BY created_at DESC LIMIT 200`,
      )
      .all<{ type: string; observation: string }>();
    openKeys = new Set(
      (existing.results || []).map((r) => `${r.type}::${r.observation}`),
    );
  } catch {
    /* table may not exist yet */
  }

  for (const sig of signals) {
    const type = normalizeObservationType(sig.type);
    const observation =
      type === "SITE_SUGGESTION" && !/suggestion only/i.test(sig.observation)
        ? `${sig.observation} (Suggestion only — do not auto-rewrite production content.)`
        : sig.observation;
    const key = `${type}::${observation}`;
    if (openKeys.has(key)) continue;

    const id = newId("obs");
    try {
      await db
        .prepare(
          `INSERT INTO site_observations
           (id, type, observation, supporting_metrics, confidence, status, created_at)
           VALUES (?, ?, ?, ?, ?, 'open', ?)`,
        )
        .bind(
          id,
          type,
          observation,
          JSON.stringify({
            ...sig.supportingMetrics,
            autonomy: "suggestion_only",
          }),
          sig.confidence,
          now,
        )
        .run();
      openKeys.add(key);
      created++;
    } catch {
      /* table may not exist yet */
    }
  }
  return created;
}

export async function listOwnerObservations(
  db: D1Database,
  status?: string,
  limit = 50,
): Promise<SiteObservation[]> {
  try {
    if (status) {
      const rows = await db
        .prepare(
          `SELECT id, type, observation, supporting_metrics, confidence, status, created_at
           FROM site_observations WHERE status = ?
           ORDER BY created_at DESC LIMIT ?`,
        )
        .bind(status, limit)
        .all<SiteObservation>();
      return rows.results || [];
    }
    const rows = await db
      .prepare(
        `SELECT id, type, observation, supporting_metrics, confidence, status, created_at
         FROM site_observations ORDER BY created_at DESC LIMIT ?`,
      )
      .bind(limit)
      .all<SiteObservation>();
    return rows.results || [];
  } catch {
    return [];
  }
}

export async function patchObservationStatus(
  db: D1Database,
  id: string,
  status: "open" | "accepted" | "dismissed",
): Promise<boolean> {
  try {
    const result = await db
      .prepare("UPDATE site_observations SET status = ? WHERE id = ?")
      .bind(status, id)
      .run();
    return (result.meta.changes ?? 0) > 0;
  } catch {
    return false;
  }
}
