/**
 * Model tier routing + rough cost estimation (no DB required).
 */

import type { IntentComplexity, IntentKind } from "./intent";

export type ModelTier = "zero" | "cheap" | "strong";

export type ModelChoice = {
  tier: ModelTier;
  modelId: string;
};

export type TokenUsage = {
  inputTokens: number;
  outputTokens: number;
  cachedTokens?: number;
};

/** USD per 1M tokens — fallback when D1 pricing row missing. */
const FALLBACK_RATES: Record<string, { input: number; output: number; cached?: number }> = {
  "gpt-4.1-mini": { input: 0.4, output: 1.6, cached: 0.1 },
  "gpt-4.1": { input: 2.0, output: 8.0, cached: 0.5 },
  "gpt-4o-mini": { input: 0.15, output: 0.6, cached: 0.075 },
};

const CHEAP_DEFAULT = "gpt-4.1-mini";
const STRONG_DEFAULT = "gpt-4.1";

export function pickModel(args: {
  complexity: IntentComplexity;
  kind: IntentKind;
  openaiModel?: string;
  cheapModel?: string;
  strongModel?: string;
}): ModelChoice {
  const configured = (args.openaiModel || "").trim();
  const cheap = (args.cheapModel || "").trim() || CHEAP_DEFAULT;
  const strong = (args.strongModel || "").trim() || STRONG_DEFAULT;

  if (args.kind === "casual" && args.complexity === "low") {
    return { tier: "cheap", modelId: configured || cheap };
  }

  if (args.complexity === "high" || args.kind === "owner_action" || args.kind === "external") {
    return { tier: "strong", modelId: configured || strong };
  }

  return { tier: "cheap", modelId: configured || cheap };
}

export function estimateCost(usage: TokenUsage, modelId: string): number {
  const rates = FALLBACK_RATES[modelId] || FALLBACK_RATES[CHEAP_DEFAULT]!;
  const cached = Math.min(usage.cachedTokens ?? 0, usage.inputTokens);
  const uncachedInput = Math.max(0, usage.inputTokens - cached);
  const cachedRate = rates.cached ?? rates.input * 0.25;
  const cost =
    (uncachedInput / 1_000_000) * rates.input +
    (cached / 1_000_000) * cachedRate +
    (usage.outputTokens / 1_000_000) * rates.output;
  return Math.round(cost * 1_000_000) / 1_000_000;
}
