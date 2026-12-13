"use client";

import {
  Check,
  Copy,
  Pencil,
  RotateCcw,
  Square,
  Volume2,
  X,
} from "lucide-react";
import * as React from "react";
import { CharacterAvatar } from "@/components/characters/CharacterAvatar";
import { MarkdownContent } from "@/components/chat/MarkdownContent";
import { Button } from "@/components/ui/Button";
import type { Character, ChatMessage } from "@/types/domain";

interface MessageBubbleProps {
  message: ChatMessage;
  character: Character;
  isLatestAssistant: boolean;
  isSpeakingThis: boolean;
  disabledActions: boolean;
  onCopy: (content: string) => void;
  onToggleSpeak: (message: ChatMessage) => void;
  onEditUserMessage: (message: ChatMessage, newContent: string) => void;
  onRegenerate: (assistantMessage: ChatMessage) => void;
  onRetryFailed: (failedMessage: ChatMessage) => void;
}

function formatMessageTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function MessageBubble({
  message,
  character,
  isLatestAssistant,
  isSpeakingThis,
  disabledActions,
  onCopy,
  onToggleSpeak,
  onEditUserMessage,
  onRegenerate,
  onRetryFailed,
}: MessageBubbleProps) {
  const [copied, setCopied] = React.useState(false);
  const [editing, setEditing] = React.useState(false);
  const [draftEdit, setDraftEdit] = React.useState(message.content);

  const isUser = message.role === "user";
  const isStreamingEmpty =
    !isUser && message.status === "streaming" && !message.content.trim();

  const handleCopy = () => {
    onCopy(message.content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftEdit.trim();
    if (!trimmed) return;
    setEditing(false);
    onEditUserMessage(message, trimmed);
  };

  return (
    <article
      aria-label={`${isUser ? "You" : character.name} message`}
      className={`flex gap-2.5 sm:gap-3 ${isUser ? "justify-end" : "justify-start"}`}
    >
      {!isUser ? (
        <CharacterAvatar
          avatar={character.avatar}
          name={character.name}
          size="sm"
          className="mt-1"
        />
      ) : null}

      <div
        className={`flex min-w-0 max-w-[90%] flex-col sm:max-w-[78%] ${
          isUser ? "items-end" : "items-start"
        }`}
      >
        <div
          className={`w-full rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 ${
            isUser
              ? "bg-raised text-ink border border-hairline"
              : "bg-surface text-ink border border-hairline"
          }`}
        >
          {editing ? (
            <form onSubmit={handleSaveEdit} className="space-y-2.5">
              <textarea
                value={draftEdit}
                onChange={(e) => setDraftEdit(e.target.value)}
                rows={3}
                aria-label="Edit message"
                className="w-full rounded-lg border border-hairline-strong bg-page p-2.5 text-[14px] text-ink focus:border-teal dark:focus:border-salmon focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setEditing(false);
                    setDraftEdit(message.content);
                  }}
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Cancel</span>
                </Button>
                <Button size="sm" type="submit" variant="primary">
                  Save & send
                </Button>
              </div>
            </form>
          ) : isStreamingEmpty ? (
            <div
              aria-label={`${character.name} is typing`}
              className="flex items-center gap-1 py-1 text-[13px] text-ink-muted"
            >
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-teal dark:bg-salmon" />
              <span
                className="typing-dot h-1.5 w-1.5 rounded-full bg-teal dark:bg-salmon"
                style={{ animationDelay: "180ms" }}
              />
              <span
                className="typing-dot h-1.5 w-1.5 rounded-full bg-teal dark:bg-salmon"
                style={{ animationDelay: "360ms" }}
              />
              <span className="ml-2">{character.name} is composing</span>
            </div>
          ) : message.status === "error" && !message.content.trim() ? (
            <div className="space-y-2">
              <p className="text-[14px] text-negative">
                {message.errorMessage ?? "Unable to generate a response."}
              </p>
              <Button
                size="sm"
                variant="secondary"
                disabled={disabledActions}
                onClick={() => onRetryFailed(message)}
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Retry</span>
              </Button>
            </div>
          ) : isUser ? (
            <p className="whitespace-pre-wrap text-[15px] leading-[1.6] text-ink break-words">
              {message.content}
            </p>
          ) : (
            <div className="space-y-2">
              <MarkdownContent content={message.content} />
              {message.status === "stopped" ? (
                <p className="text-[12px] text-ink-muted">
                  Generation stopped
                </p>
              ) : null}
              {message.status === "error" && message.errorMessage ? (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-2 text-[12px] text-negative">
                  <span>{message.errorMessage}</span>
                  <button
                    type="button"
                    disabled={disabledActions}
                    onClick={() => onRetryFailed(message)}
                    className="inline-flex items-center gap-1 font-medium underline cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
                    <span>Retry</span>
                  </button>
                </div>
              ) : null}
            </div>
          )}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2 px-1 text-[12px] text-ink-muted">
          <time
            dateTime={new Date(message.createdAt).toISOString()}
            className="font-mono tabular-nums"
          >
            {formatMessageTime(message.createdAt)}
          </time>

          {message.status !== "streaming" && message.content.trim() ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleCopy}
                aria-label="Copy message"
                title="Copy"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-raised hover:text-ink transition-colors cursor-pointer"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-positive" strokeWidth={1.5} />
                ) : (
                  <Copy className="h-4 w-4" strokeWidth={1.5} />
                )}
              </button>

              {!isUser ? (
                <button
                  type="button"
                  onClick={() => onToggleSpeak(message)}
                  aria-label={isSpeakingThis ? "Stop reading aloud" : "Read aloud"}
                  title={isSpeakingThis ? "Stop reading" : "Read aloud"}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-raised hover:text-ink transition-colors cursor-pointer"
                >
                  {isSpeakingThis ? (
                    <Square className="h-3.5 w-3.5 text-teal dark:text-salmon" strokeWidth={1.5} />
                  ) : (
                    <Volume2 className="h-4 w-4" strokeWidth={1.5} />
                  )}
                </button>
              ) : null}

              {isUser && !editing ? (
                <button
                  type="button"
                  disabled={disabledActions}
                  onClick={() => {
                    setDraftEdit(message.content);
                    setEditing(true);
                  }}
                  aria-label="Edit message"
                  title="Edit"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-raised hover:text-ink transition-colors disabled:opacity-40 cursor-pointer"
                >
                  <Pencil className="h-4 w-4" strokeWidth={1.5} />
                </button>
              ) : null}

              {!isUser && isLatestAssistant ? (
                <button
                  type="button"
                  disabled={disabledActions}
                  onClick={() => onRegenerate(message)}
                  aria-label="Regenerate response"
                  title="Regenerate (uses 1 daily request)"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-raised hover:text-ink transition-colors disabled:opacity-40 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}
