/**
 * Request tracing for Ask Shirley agent turns.
 */

import type { ClassifiedIntent } from "./intent";
import type { ProvenanceRef } from "./provenance";
import type { ModelTier } from "./modelRouter";

export type TurnTrace = {
  requestId: string;
  intent: ClassifiedIntent;
  sources: ProvenanceRef[];
  tools: string[];
  model: { tier: ModelTier; modelId: string };
  latencyMs?: number;
  inputTokens?: number;
  outputTokens?: number;
  estimatedCostUsd?: number;
  error?: string;
};

export function createRequestId(): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 10);
  return `as_${ts}_${rand}`;
}
