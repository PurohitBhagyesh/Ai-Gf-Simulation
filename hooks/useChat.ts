"use client";

import { useLiveQuery } from "dexie-react-hooks";
import * as React from "react";
import { MAX_RECENT_MESSAGES_FOR_CONTEXT } from "@/config/constants";
import {
  buildRollingSummary,
  extractSafeMemoryCandidates,
} from "@/lib/ai/memory-extractor";
import { getDb } from "@/lib/database/db";
import {
  addCharacterMemory,
  addMessage,
  deleteMessagesFromTimestamp,
  getMemoriesForCharacter,
  getMessagesForCharacter,
  updateCharacter,
  updateMessage,
} from "@/lib/database/repository";
import { buildBudgetedContext } from "@/lib/memory/context-budget";
import type {
  Character,
  ChatMessage,
  UsageQuotaInfo,
} from "@/types/domain";

interface UseChatOptions {
  character: Character | null;
  onQuotaUpdate: (quota: UsageQuotaInfo) => void;
  onAssistantCompleted?: (text: string) => void;
}

type StreamChunk =
  | { type: "quota"; quota: UsageQuotaInfo }
  | { type: "delta"; text: string }
  | { type: "done"; aborted?: boolean }
  | { type: "error"; code?: string; error: string };

export function useChat({
  character,
  onQuotaUpdate,
  onAssistantCompleted,
}: UseChatOptions) {
  const [isStreaming, setIsStreaming] = React.useState(false);
  const [streamingOverride, setStreamingOverride] = React.useState<{
    id: string;
    content: string;
  } | null>(null);

  const abortRef = React.useRef<AbortController | null>(null);
  const inFlightRef = React.useRef(false);

  const storedMessages = useLiveQuery(async () => {
    if (!character) return [];
    const db = getDb();
    return db.messages
      .where("[characterId+createdAt]")
      .between([character.id, -Infinity], [character.id, Infinity])
      .toArray();
  }, [character?.id]);

  const messages = React.useMemo(() => {
    const base = storedMessages ?? [];
    if (!streamingOverride) return base;
    return base.map((m) =>
      m.id === streamingOverride.id
        ? { ...m, content: streamingOverride.content }
        : m
    );
  }, [storedMessages, streamingOverride]);

  const runAssistantTurn = React.useCallback(
    async (params: {
      activeCharacter: Character;
      userText: string;
      priorMessages: ChatMessage[];
    }) => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      setIsStreaming(true);

      const assistantRecord = await addMessage({
        characterId: params.activeCharacter.id,
        role: "assistant",
        content: "",
        status: "streaming",
        createdAt: Date.now() + 1,
      });

      const controller = new AbortController();
      abortRef.current = controller;

      let accumulated = "";
      setStreamingOverride({ id: assistantRecord.id, content: "" });

      try {
        const memories = await getMemoriesForCharacter(params.activeCharacter.id);
        const budgeted = buildBudgetedContext({
          character: params.activeCharacter,
          memories,
          messages: params.priorMessages,
          userMessage: params.userText,
        });

        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            character: {
              id: params.activeCharacter.id,
              name: params.activeCharacter.name,
              partnerType: params.activeCharacter.partnerType,
              personality: params.activeCharacter.personality,
              customPersonality: params.activeCharacter.customPersonality,
              language: params.activeCharacter.language,
              conversationStyle: params.activeCharacter.conversationStyle,
              responseLength: params.activeCharacter.responseLength,
              memoryEnabled: params.activeCharacter.memoryEnabled,
              rollingSummary: budgeted.rollingSummary,
            },
            memories: budgeted.selectedMemories,
            history: budgeted.recentHistory,
            userMessage: params.userText,
          }),
        });

        if (!response.ok) {
          const errPayload = (await response.json().catch(() => null)) as {
            error?: string;
            quota?: UsageQuotaInfo;
          } | null;
          if (errPayload?.quota) {
            onQuotaUpdate(errPayload.quota);
          }
          await updateMessage(assistantRecord.id, {
            status: "error",
            errorMessage:
              errPayload?.error ??
              `Request failed with status ${response.status}.`,
          });
          return;
        }

        const reader = response.body?.getReader();
        if (!reader) {
          await updateMessage(assistantRecord.id, {
            status: "error",
            errorMessage: "Streaming response could not be opened.",
          });
          return;
        }

        const decoder = new TextDecoder();
        let buffer = "";
        let streamError: string | null = null;
        let streamAborted = false;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line) continue;
            let parsed: StreamChunk;
            try {
              parsed = JSON.parse(line) as StreamChunk;
            } catch {
              continue;
            }

            if (parsed.type === "quota") {
              onQuotaUpdate(parsed.quota);
            } else if (parsed.type === "delta") {
              accumulated += parsed.text;
              setStreamingOverride({
                id: assistantRecord.id,
                content: accumulated,
              });
            } else if (parsed.type === "error") {
              streamError = parsed.error;
            } else if (parsed.type === "done") {
              streamAborted = Boolean(parsed.aborted);
            }
          }
        }

        if (streamError) {
          await updateMessage(assistantRecord.id, {
            content: accumulated,
            status: "error",
            errorMessage: streamError,
          });
        } else if (streamAborted) {
          await updateMessage(assistantRecord.id, {
            content: accumulated,
            status: "stopped",
          });
        } else {
          await updateMessage(assistantRecord.id, {
            content: accumulated,
            status: "complete",
          });
          onAssistantCompleted?.(accumulated);

          // Update intelligent conversation memory & rolling summary
          if (params.activeCharacter.memoryEnabled) {
            const existingMemories = await getMemoriesForCharacter(
              params.activeCharacter.id
            );
            const candidates = extractSafeMemoryCandidates(
              params.userText,
              existingMemories
            );
            for (const cand of candidates) {
              await addCharacterMemory({
                characterId: params.activeCharacter.id,
                content: cand.content,
                category: cand.category,
                source: "extracted",
                approved: true,
              });
            }

            const allNow = await getMessagesForCharacter(
              params.activeCharacter.id
            );
            if (allNow.length > MAX_RECENT_MESSAGES_FOR_CONTEXT + 4) {
              const olderSlice = allNow.slice(
                0,
                allNow.length - MAX_RECENT_MESSAGES_FOR_CONTEXT
              );
              const nextSummary = buildRollingSummary(
                olderSlice,
                params.activeCharacter.rollingSummary
              );
              await updateCharacter(params.activeCharacter.id, {
                rollingSummary: nextSummary,
              });
            }
          }
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          await updateMessage(assistantRecord.id, {
            content: accumulated,
            status: "stopped",
          });
        } else {
          await updateMessage(assistantRecord.id, {
            content: accumulated,
            status: "error",
            errorMessage:
              "Network interruption occurred before the response finished.",
          });
        }
      } finally {
        setStreamingOverride(null);
        abortRef.current = null;
        inFlightRef.current = false;
        setIsStreaming(false);
      }
    },
    [onAssistantCompleted, onQuotaUpdate]
  );

  const sendUserMessage = React.useCallback(
    async (rawText: string) => {
      if (!character || inFlightRef.current) return;
      const trimmed = rawText.trim();
      if (!trimmed) return;

      const prior = await getMessagesForCharacter(character.id);
      await addMessage({
        characterId: character.id,
        role: "user",
        content: trimmed,
        status: "complete",
        createdAt: Date.now(),
      });

      await runAssistantTurn({
        activeCharacter: character,
        userText: trimmed,
        priorMessages: prior,
      });
    },
    [character, runAssistantTurn]
  );

  const editAndResend = React.useCallback(
    async (userMsg: ChatMessage, newContent: string) => {
      if (!character || inFlightRef.current) return;
      const trimmed = newContent.trim();
      if (!trimmed) return;

      await deleteMessagesFromTimestamp(character.id, userMsg.createdAt + 1);
      await updateMessage(userMsg.id, {
        content: trimmed,
        status: "complete",
      });

      const updatedAll = await getMessagesForCharacter(character.id);
      const prior = updatedAll.filter((m) => m.createdAt < userMsg.createdAt);

      await runAssistantTurn({
        activeCharacter: character,
        userText: trimmed,
        priorMessages: prior,
      });
    },
    [character, runAssistantTurn]
  );

  const regenerateAssistant = React.useCallback(
    async (assistantMsg: ChatMessage) => {
      if (!character || inFlightRef.current) return;

      const all = await getMessagesForCharacter(character.id);
      const idx = all.findIndex((m) => m.id === assistantMsg.id);
      if (idx === -1) return;

      const precedingUsers = all.slice(0, idx).filter((m) => m.role === "user");
      const lastUser = precedingUsers[precedingUsers.length - 1];
      if (!lastUser) return;

      await deleteMessagesFromTimestamp(character.id, assistantMsg.createdAt);
      const prior = all.filter((m) => m.createdAt < lastUser.createdAt);

      await runAssistantTurn({
        activeCharacter: character,
        userText: lastUser.content,
        priorMessages: prior,
      });
    },
    [character, runAssistantTurn]
  );

  const stopGeneration = React.useCallback(() => {
    abortRef.current?.abort();
  }, []);

  return {
    messages,
    isStreaming,
    sendUserMessage,
    editAndResend,
    regenerateAssistant,
    stopGeneration,
  };
}
