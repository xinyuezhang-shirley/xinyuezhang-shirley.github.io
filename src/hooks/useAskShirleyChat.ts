import { useCallback, useEffect, useRef, useState } from "react";
import {
  getWelcomeMessage,
  respondAskShirley,
  type AskShirleyChatMessage,
} from "@/lib/askShirleyResponder";
import type { AskShirleyCitation } from "@/ask-shirley/types";
import { setOwnerConversationId } from "@/lib/askShirleyOwnerApi";
import { shouldRetryAskSend } from "@/lib/askShirleySendPolicy";

const STORAGE_KEY = "ask-shirley:v4:messages";
const MAX_STORED_MESSAGES = 50;
const MAX_STORAGE_CHARS = 100_000;

function uid(): string {
  return `m-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const t = window.setTimeout(() => resolve(), ms);
    signal?.addEventListener(
      "abort",
      () => {
        window.clearTimeout(t);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true },
    );
  });
}

function pruneMessages(messages: AskShirleyChatMessage[]): AskShirleyChatMessage[] {
  let next = messages;
  if (next.length > MAX_STORED_MESSAGES) {
    const welcome = next.find((m) => m.id === "welcome");
    const tail = next.slice(-MAX_STORED_MESSAGES + (welcome ? 1 : 0));
    next = welcome && !tail.some((m) => m.id === "welcome") ? [welcome, ...tail] : tail;
  }

  let serialized = JSON.stringify(next);
  while (serialized.length > MAX_STORAGE_CHARS && next.length > 2) {
    const idx = next.findIndex((m) => m.id !== "welcome");
    if (idx < 0) break;
    next = [...next.slice(0, idx), ...next.slice(idx + 1)];
    serialized = JSON.stringify(next);
  }
  return next;
}

function loadMessages(): AskShirleyChatMessage[] {
  if (typeof window === "undefined") return [getWelcomeMessage()];
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem("ask-shirley:v3:messages");
    if (!raw) return [getWelcomeMessage()];
    const parsed = JSON.parse(raw) as AskShirleyChatMessage[];
    if (!Array.isArray(parsed) || parsed.length === 0) return [getWelcomeMessage()];
    // Never keep /owner credential lines in persisted transcript.
    return pruneMessages(
      parsed.filter((m) => !/^\/owner\b/i.test((m.content || "").trim())),
    );
  } catch {
    return [getWelcomeMessage()];
  }
}

function formatCitations(citations?: AskShirleyCitation[]): string | null {
  if (!citations?.length) return null;
  return citations.map((c) => `• ${c.title}\n  ${c.url}`).join("\n");
}

export function useAskShirleyChat(opts?: {
  onOwnerModeChange?: (active: boolean) => void;
}) {
  const [messages, setMessages] = useState<AskShirleyChatMessage[]>(() => loadMessages());
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedMessage, setFailedMessage] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const sendingRef = useRef(false);
  const hydrated = useRef(false);
  const onOwnerModeChange = opts?.onOwnerModeChange;

  useEffect(() => {
    hydrated.current = true;
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    try {
      const pruned = pruneMessages(
        messages.filter((m) => !/^\/owner\b/i.test((m.content || "").trim())),
      );
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pruned));
    } catch {
      /* ignore */
    }
  }, [messages]);

  const clearChat = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    sendingRef.current = false;
    setIsTyping(false);
    setError(null);
    setFailedMessage(null);
    setMessages([getWelcomeMessage()]);
    setOwnerConversationId(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem("ask-shirley:v3:messages");
    } catch {
      /* ignore */
    }
  }, []);

  const sendMessage = useCallback(
    async (
      text: string,
      meta?: { uploadObjectIds?: string[]; replaceFailedMessage?: boolean },
    ) => {
      const trimmed = text.trim();
      if (!trimmed || sendingRef.current) return;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      sendingRef.current = true;
      setError(null);
      setFailedMessage(null);

      const isAuthCommand = /^\/owner\b/i.test(trimmed);
      const apiContent =
        meta?.uploadObjectIds?.length && !isAuthCommand
          ? `${trimmed}\n\n[uploads:${meta.uploadObjectIds.join(",")}]`
          : trimmed;

      const userMsg: AskShirleyChatMessage = {
        id: uid(),
        role: "user",
        content: trimmed.slice(0, 1500),
        createdAt: Date.now(),
      };

      let nextMessages: AskShirleyChatMessage[] = [];
      setMessages((prev) => {
        // A manual retry reuses the existing user bubble instead of duplicating it.
        const base = meta?.replaceFailedMessage
          ? (() => {
              const index = [...prev]
                .reverse()
                .findIndex((message) => message.role === "user" && message.content === trimmed);
              if (index < 0) return prev;
              const originalIndex = prev.length - 1 - index;
              return prev.filter((_, messageIndex) => messageIndex !== originalIndex);
            })()
          : prev;
        // Optimistic UI — auth commands are removed after response.
        nextMessages = pruneMessages([...base, userMsg]);
        return nextMessages;
      });
      setIsTyping(true);

      try {
        const apiMessages = nextMessages.map((m, i) =>
          i === nextMessages.length - 1 && m.id === userMsg.id
            ? { ...m, content: apiContent.slice(0, 2000) }
            : m,
        );
        let reply;
        try {
          reply = await respondAskShirley({ messages: apiMessages, signal: controller.signal });
        } catch (firstErr) {
          const code = firstErr instanceof Error ? firstErr.message : "";
          if (shouldRetryAskSend(code) && !controller.signal.aborted) {
            setOwnerConversationId(null);
            await sleep(450, controller.signal);
            reply = await respondAskShirley({ messages: apiMessages, signal: controller.signal });
          } else {
            throw firstErr;
          }
        }
        if (controller.signal.aborted) return;

        if (typeof reply.ownerMode === "boolean") {
          onOwnerModeChange?.(reply.ownerMode);
        }

        if (reply.suppressUserMessage || isAuthCommand) {
          setMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
        }

        const bubbles = reply.messages.length > 0 ? reply.messages : [reply.answer];
        const citationBlock = formatCitations(reply.citations);

        for (let i = 0; i < bubbles.length; i++) {
          if (controller.signal.aborted) return;
          if (i > 0) {
            await sleep(250 + Math.floor(Math.random() * 450), controller.signal);
          }
          let content = bubbles[i]!;
          if (i === bubbles.length - 1 && citationBlock) {
            content = `${content}\n\nSources:\n${citationBlock}`;
          }
          const assistantMsg: AskShirleyChatMessage = {
            id: uid(),
            role: "assistant",
            content,
            createdAt: Date.now(),
            grounding: reply.grounding,
            relatedTopics: i === 0 ? reply.relatedTopics : [],
          };
          setMessages((prev) => pruneMessages([...prev, assistantMsg]));
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (isAuthCommand) {
          setMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
        }
        const rawCode = err instanceof Error ? err.message : "";
        const [code, requestId] = rawCode.split(":", 2);
        setFailedMessage(trimmed);
        if (code === "rate_limit" || code === "http_429") {
          setError("Slow down a sec — too many messages. Try again shortly.");
        } else if (code === "http_403") {
          setError("Couldn't reach Ask Shirley from this origin (CORS). Use the live site or allowed localhost port.");
        } else if (code === "prep" || code === "http_500") {
          setOwnerConversationId(null);
          setError(`I couldn't prepare that reply. Retry it${requestId ? ` · ${requestId}` : ""}.`);
        } else if (code === "timeout") {
          setError("That reply took too long. Your message is still here—retry it?");
        } else if (code === "upstream") {
          setError(`The model hiccuped. Retry this message${requestId ? ` · ${requestId}` : ""}.`);
        } else if (code === "quota") {
          setError(`Ask Shirley is set up, but her API credits are empty${requestId ? ` · ${requestId}` : ""}.`);
        } else {
          setError(`I couldn't reach Ask Shirley. Retry this message${requestId ? ` · ${requestId}` : ""}.`);
        }
      } finally {
        if (abortRef.current === controller) {
          setIsTyping(false);
          abortRef.current = null;
        }
        sendingRef.current = false;
      }
    },
    [onOwnerModeChange],
  );

  return {
    messages,
    isTyping,
    error,
    failedMessage,
    retryFailed: failedMessage
      ? () => void sendMessage(failedMessage, { replaceFailedMessage: true })
      : null,
    sendMessage,
    clearChat,
  };
}
