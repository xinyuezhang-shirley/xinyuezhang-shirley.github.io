/**
 * OpenAI Responses API helper for Ask Shirley (character-turn schema).
 */

import { parseGeneratedTurn, messagesToAnswer } from "../../../../src/ask-shirley/runtime/parseTurn";
import type { ShirleyTurnState } from "../../../../src/ask-shirley/runtime/state";
import { extractUsageFromOpenAI } from "../analytics/pricing";

export type AskShirleyModelResult = {
  answer: string;
  messages: string[];
  grounding: "documented" | "interpretive" | "unknown";
  relatedTopics: string[];
  /** Hidden — never send to browsers in production responses if undesired. */
  state: ShirleyTurnState;
  usage: {
    inputTokens: number;
    outputTokens: number;
    cachedTokens: number;
  };
};

export type ChatTurn = {
  role: "user" | "assistant";
  content: string;
};

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    state: {
      type: "object",
      properties: {
        tone: {
          type: "string",
          enum: [
            "casual",
            "playful",
            "curious",
            "supportive",
            "serious",
            "excited",
            "defensive",
            "neutral",
          ],
        },
        userEmotion: {
          type: "string",
          enum: [
            "unknown",
            "neutral",
            "happy",
            "excited",
            "sad",
            "anxious",
            "angry",
            "disappointed",
            "playful",
          ],
        },
        attention: { type: "string" },
        immediateReaction: { type: "string" },
        relevantMemoryIds: { type: "array", items: { type: "string" } },
        relevantExampleIds: { type: "array", items: { type: "string" } },
        intention: {
          type: "string",
          enum: [
            "react",
            "answer",
            "comfort",
            "ask_specific_question",
            "share_related_detail",
            "joke",
            "agree",
            "disagree",
            "clarify",
            "continue_topic",
            "change_topic",
            "pause",
            "celebrate",
          ],
        },
        shouldAskQuestion: { type: "boolean" },
        responseLength: {
          type: "string",
          enum: ["tiny", "short", "medium", "long"],
        },
        messageCount: { type: "integer", enum: [1, 2, 3] },
      },
      required: [
        "tone",
        "userEmotion",
        "attention",
        "immediateReaction",
        "relevantMemoryIds",
        "relevantExampleIds",
        "intention",
        "shouldAskQuestion",
        "responseLength",
        "messageCount",
      ],
      additionalProperties: false,
    },
    messages: {
      type: "array",
      items: { type: "string" },
      minItems: 1,
      maxItems: 3,
    },
    grounding: {
      type: "string",
      enum: ["documented", "interpretive", "unknown"],
    },
    relatedTopics: {
      type: "array",
      items: { type: "string" },
    },
  },
  required: ["state", "messages", "grounding", "relatedTopics"],
  additionalProperties: false,
} as const;

function extractOutputText(payload: unknown): string {
  if (!payload || typeof payload !== "object") return "";
  const obj = payload as Record<string, unknown>;

  if (typeof obj.output_text === "string" && obj.output_text.trim()) {
    return obj.output_text;
  }

  const output = obj.output;
  if (!Array.isArray(output)) return "";

  const chunks: string[] = [];
  for (const item of output) {
    if (!item || typeof item !== "object") continue;
    const content = (item as { content?: unknown }).content;
    if (!Array.isArray(content)) continue;
    for (const part of content) {
      if (!part || typeof part !== "object") continue;
      const p = part as { type?: string; text?: string };
      if ((p.type === "output_text" || p.type === "text") && typeof p.text === "string") {
        chunks.push(p.text);
      }
    }
  }
  return chunks.join("");
}

export async function askShirleyWithOpenAI(args: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  history: ChatTurn[];
  message: string;
}): Promise<AskShirleyModelResult> {
  const input: Array<{ role: string; content: string }> = [
    { role: "system", content: args.systemPrompt },
  ];

  for (const turn of args.history) {
    input.push({ role: turn.role, content: turn.content });
  }
  input.push({ role: "user", content: args.message });

  const requestBody = JSON.stringify({
    model: args.model,
    max_output_tokens: 1200,
    input,
    text: {
      format: {
        type: "json_schema",
        name: "ask_shirley_turn",
        strict: true,
        schema: RESPONSE_SCHEMA,
      },
    },
  });

  let res: Response | null = null;
  let failureCode: string | null = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    res = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${args.apiKey}`,
        "Content-Type": "application/json",
        "X-Client-Request-Id": crypto.randomUUID(),
      },
      body: requestBody,
    });
    if (!res.ok) {
      const payload = await res.clone().json().catch(() => null) as {
        error?: { type?: string; code?: string };
      } | null;
      const upstreamCode = payload?.error?.code || payload?.error?.type || "";
      if (upstreamCode === "credit_balance_exhausted" || upstreamCode === "insufficient_quota") {
        failureCode = "openai_insufficient_quota";
      }
    }
    const retryable =
      failureCode !== "openai_insufficient_quota" &&
      (res.status === 408 || res.status === 429 || res.status >= 500);
    if (res.ok || !retryable || attempt === 1) break;
    await new Promise((resolve) => setTimeout(resolve, 350));
  }

  if (!res || !res.ok) {
    const status = res?.status ?? 0;
    console.error(JSON.stringify({ event: "openai_responses_failed", status, model: args.model }));
    throw new Error(failureCode || `openai_http_${status}`);
  }

  const payload: unknown = await res.json();
  const text = extractOutputText(payload);
  if (!text) {
    throw new Error("openai_empty_output");
  }

  const turn = parseGeneratedTurn(text);
  return {
    answer: messagesToAnswer(turn.messages),
    messages: turn.messages,
    grounding: turn.grounding,
    relatedTopics: turn.relatedTopics,
    state: turn.state,
    usage: extractUsageFromOpenAI(payload),
  };
}
