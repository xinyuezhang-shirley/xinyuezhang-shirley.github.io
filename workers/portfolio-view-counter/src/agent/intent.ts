/**
 * Lightweight intent classification — deterministic, no LLM.
 */

import type { OwnerRole } from "../lib/auth";

export type IntentKind =
  | "casual"
  | "about_shirley"
  | "project"
  | "site_search"
  | "owner_action"
  | "external"
  | "meta";

export type IntentComplexity = "low" | "high";

export type ClassifiedIntent = {
  kind: IntentKind;
  needsRetrieval: boolean;
  needsTools: boolean;
  complexity: IntentComplexity;
};

function isOwnerAction(message: string, role: OwnerRole): boolean {
  if (role !== "owner") return false;
  return (
    /^(remember that|remember:|save this|keep this as a preference)\b/i.test(message) ||
    /\b(create (a )?thought|save (this )?dream|publish (the )?(essay|writing|draft))\b/i.test(message) ||
    /\b(show my notes|search notes|list drafts|show (me )?thoughts)\b/i.test(message) ||
    /\b(what (did|have) i (change|publish|update)|activity (log|history))\b/i.test(message)
  );
}

function isExternal(message: string): boolean {
  const m = message.toLowerCase();
  if (/\b(rewrite|rephrase|edit this|make this shorter|summarize this)\b/.test(m)) {
    return false;
  }
  return (
    /\b(latest|today|current|news|price|version|released|schedule|law|policy|who won|what happened)\b/.test(
      m,
    ) || /\b(search|look up|google|sources?)\b/.test(m)
  );
}

function isMeta(message: string): boolean {
  return /\b(ask shirley|how do you work|what model|system prompt|who made you|are you (an )?ai)\b/i.test(
    message,
  );
}

function isAboutShirley(message: string): boolean {
  return /\b(who (is|are) (you|shirley)|tell me about (yourself|shirley)|about shirley|your background|your story)\b/i.test(
    message,
  );
}

function isProject(message: string): boolean {
  return /\b(project|portfolio|echo|nommi|muselab|differ|ironclad|tesla|research|poem-to-song|airbnb)\b/i.test(
    message,
  );
}

function isSiteSearch(message: string): boolean {
  return /\b(on (this|your) site|where (is|can i find)|what pages|show me (the )?(work|research|creative)|browse)\b/i.test(
    message,
  );
}

function isHighComplexity(message: string, kind: IntentKind): boolean {
  if (kind === "owner_action" || kind === "external") return true;
  if (message.length > 400) return true;
  if (/\b(compare|explain (in detail|why)|walk me through|pros and cons)\b/i.test(message)) {
    return true;
  }
  return false;
}

export function classifyIntent(message: string, role: OwnerRole): ClassifiedIntent {
  const trimmed = message.trim();
  if (!trimmed) {
    return { kind: "casual", needsRetrieval: false, needsTools: false, complexity: "low" };
  }

  let kind: IntentKind = "casual";

  if (isMeta(trimmed)) {
    kind = "meta";
  } else if (isOwnerAction(trimmed, role)) {
    kind = "owner_action";
  } else if (isExternal(trimmed)) {
    kind = "external";
  } else if (isSiteSearch(trimmed)) {
    kind = "site_search";
  } else if (isProject(trimmed)) {
    kind = "project";
  } else if (isAboutShirley(trimmed)) {
    kind = "about_shirley";
  }

  const needsRetrieval =
    kind === "project" ||
    kind === "site_search" ||
    kind === "about_shirley" ||
    (kind === "casual" && isProject(trimmed));

  const needsTools =
    kind === "owner_action" ||
    kind === "external" ||
    (needsRetrieval && kind === "project");

  const complexity = isHighComplexity(trimmed, kind) ? "high" : "low";

  return { kind, needsRetrieval, needsTools, complexity };
}
