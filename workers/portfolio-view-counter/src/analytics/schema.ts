/** Allowlisted analytics event names + metadata keys. */

export const ALLOWED_EVENT_NAMES = [
  "session_started",
  "session_ended",
  "page_viewed",
  "page_exited",
  "page_left",
  "page_visibility_changed",
  "engagement_heartbeat",
  "active_time",
  "scroll_depth",
  "button_clicked",
  "link_clicked",
  "project_opened",
  "project_interacted",
  "thought_opened",
  "visitor_thought_submitted",
  "file_downloaded",
  "resume_opened",
  "resume_downloaded",
  "external_link_opened",
  "external_link_clicked",
  "chat_opened",
  "ask_shirley_opened",
  "chat_message_sent",
  "ask_shirley_question",
  "chat_response_received",
  "chat_tool_used",
  "chat_error",
  "interaction_started",
  "interaction_completed",
  "easter_egg_found",
  "dream_interaction",
  "photo_opened",
  "owner_authenticated",
  "owner_logged_out",
] as const;

export type AllowedEventName = (typeof ALLOWED_EVENT_NAMES)[number];

/** Map client alias names to canonical storage names (backward compatible). */
const EVENT_CANONICAL: Partial<Record<AllowedEventName, AllowedEventName>> = {
  page_left: "page_exited",
  active_time: "engagement_heartbeat",
  ask_shirley_opened: "chat_opened",
  ask_shirley_question: "chat_message_sent",
  external_link_clicked: "external_link_opened",
  resume_downloaded: "file_downloaded",
};

export const ALLOWED_METADATA_KEYS = new Set([
  "analyticsId",
  "category",
  "label",
  "destinationPath",
  "destinationDomain",
  "projectId",
  "thoughtId",
  "previousPath",
  "utmSource",
  "utmMedium",
  "utmCampaign",
  "activeMs",
  "scrollDepth",
  "visible",
  "screenCategory",
  "language",
  "conversationId",
  "latencyMs",
  "model",
  "toolNames",
  "errorCode",
  "isOwnerMode",
  "interactionId",
  "dreamId",
  "photoId",
  "eggId",
]);

export const MAX_EVENTS_PER_BATCH = 25;
export const MAX_METADATA_CHARS = 1500;
export const MAX_PATH_CHARS = 200;
export const MAX_TITLE_CHARS = 200;

export function isAllowedEventName(name: string): name is AllowedEventName {
  return (ALLOWED_EVENT_NAMES as readonly string[]).includes(name);
}

/** Normalize allowlisted name to canonical stored event name. */
export function canonicalEventName(name: AllowedEventName): AllowedEventName {
  return EVENT_CANONICAL[name] ?? name;
}

export function sanitizeMetadata(
  raw: unknown,
): Record<string, string | number | boolean | string[]> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const out: Record<string, string | number | boolean | string[]> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!ALLOWED_METADATA_KEYS.has(key)) continue;
    if (typeof value === "string") {
      out[key] = value.slice(0, 200);
    } else if (typeof value === "number" && Number.isFinite(value)) {
      out[key] = value;
    } else if (typeof value === "boolean") {
      out[key] = value;
    } else if (Array.isArray(value)) {
      out[key] = value
        .filter((v): v is string => typeof v === "string")
        .map((v) => v.slice(0, 64))
        .slice(0, 8);
    }
  }
  const serialized = JSON.stringify(out);
  if (serialized.length > MAX_METADATA_CHARS) return null;
  return out;
}
