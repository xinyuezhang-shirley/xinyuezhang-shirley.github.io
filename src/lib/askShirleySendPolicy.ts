/**
 * Pure send-retry policy for Ask Shirley client.
 * Used to recover from intermittent prep/upstream failures without a full Reset.
 */

export type AskSendErrorCode = string;

/** Codes that warrant clearing stale conversationId and retrying once. */
export function shouldRetryAskSend(code: AskSendErrorCode): boolean {
  return code === "prep" || code === "http_500" || code === "upstream";
}

export function shouldClearConversationId(code: AskSendErrorCode): boolean {
  return shouldRetryAskSend(code) || code === "http_500" || code === "prep";
}
