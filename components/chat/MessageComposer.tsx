"use client";

import { ArrowUp, Mic, MicOff, Square } from "lucide-react";
import * as React from "react";
import { useThemeSettings } from "@/components/layout/ThemeProvider";
import { useToast } from "@/components/ui/Toast";
import { MAX_MESSAGE_INPUT_LENGTH } from "@/config/constants";
import {
  isSpeechRecognitionSupported,
  startDictation,
} from "@/lib/audio/speech-fallback";

interface MessageComposerProps {
  characterName: string;
  language: string;
  isStreaming: boolean;
  disabled: boolean;
  disabledReason?: string;
  onSend: (text: string) => void;
  onStop: () => void;
}

export function MessageComposer({
  characterName,
  language,
  isStreaming,
  disabled,
  disabledReason,
  onSend,
  onStop,
}: MessageComposerProps) {
  const { settings } = useThemeSettings();
  const { pushToast } = useToast();
  const [text, setText] = React.useState("");
  const [dictating, setDictating] = React.useState(false);
  const micSupported = React.useSyncExternalStore(
    () => () => undefined,
    () => isSpeechRecognitionSupported(),
    () => false
  );
  const stopDictationRef = React.useRef<(() => void) | null>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);

  React.useEffect(() => {
    return () => {
      stopDictationRef.current?.();
    };
  }, []);

  React.useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }, [text]);

  const submitCurrent = () => {
    const trimmed = text.trim();
    if (!trimmed || isStreaming || disabled) return;
    onSend(trimmed);
    setText("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitCurrent();
    }
  };

  const toggleDictation = () => {
    if (dictating) {
      stopDictationRef.current?.();
      stopDictationRef.current = null;
      setDictating(false);
      return;
    }

    if (!micSupported) {
      pushToast(
        "Voice dictation is unavailable in this browser. Type your message or use Voice Mode.",
        "neutral"
      );
      return;
    }

    setDictating(true);
    const cancel = startDictation({
      language,
      continuous: false,
      onFinal: (spoken) => {
        if (settings.micAutoSend && !disabled && !isStreaming) {
          onSend(spoken);
        } else {
          setText((prev) =>
            prev.trim() ? `${prev.trim()} ${spoken}` : spoken
          );
        }
      },
      onError: (msg) => {
        pushToast(msg, "error");
        setDictating(false);
      },
      onEnd: () => {
        setDictating(false);
        stopDictationRef.current = null;
      },
    });

    if (!cancel) {
      setDictating(false);
    } else {
      stopDictationRef.current = cancel;
    }
  };

  return (
    <div className="border-t border-hairline bg-page/95 px-3 pt-3 pb-safe sm:px-6">
      <div className="mx-auto max-w-3xl">
        {disabledReason ? (
          <p className="mb-2 text-center text-[12px] text-ink-muted">
            {disabledReason}
          </p>
        ) : null}

        <div className="flex items-end gap-2 rounded-2xl border border-hairline-strong bg-surface p-2 transition-colors focus-within:border-teal dark:focus-within:border-salmon">
          <button
            type="button"
            onClick={toggleDictation}
            aria-label={dictating ? "Stop microphone input" : "Start microphone input"}
            aria-pressed={dictating}
            title={
              micSupported
                ? dictating
                  ? "Stop dictation"
                  : "Dictate with microphone"
                : "Microphone dictation unsupported in this browser"
            }
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors cursor-pointer sm:h-9 sm:w-9 sm:rounded-lg ${
              dictating
                ? "bg-salmon text-salmon-fg"
                : "text-ink-muted hover:bg-raised hover:text-ink"
            }`}
          >
            {dictating ? (
              <MicOff className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Mic className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>

          <textarea
            ref={textareaRef}
            rows={1}
            value={text}
            maxLength={MAX_MESSAGE_INPUT_LENGTH}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={disabled && !isStreaming}
            aria-label={`Message ${characterName}`}
            placeholder={`Write to ${characterName}`}
            className="max-h-42 min-h-9 flex-1 resize-none bg-transparent py-1.5 text-[16px] leading-snug text-ink placeholder:text-ink-muted focus:outline-none disabled:opacity-55 sm:text-[15px]"
          />

          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop generation"
              title="Stop generation"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-raised text-ink hover:bg-hairline-strong transition-colors cursor-pointer sm:h-9 sm:w-9"
            >
              <Square className="h-3.5 w-3.5 fill-current" strokeWidth={1.5} />
            </button>
          ) : (
            <button
              type="button"
              onClick={submitCurrent}
              disabled={!text.trim() || disabled}
              aria-label="Send message"
              title="Send message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal text-teal-fg transition-colors hover:bg-teal-hover dark:bg-salmon dark:text-salmon-fg dark:hover:bg-salmon-hover disabled:opacity-40 cursor-pointer sm:h-9 sm:w-9"
            >
              <ArrowUp className="h-4 w-4" strokeWidth={1.75} />
            </button>
          )}
        </div>

        <div className="mt-1.5 flex items-center justify-between px-1 text-[11px] text-ink-muted">
          <span className="hidden sm:inline">Enter to send · Shift + Enter for new line</span>
          <span className="ml-auto font-mono tabular-nums">
            {text.length} / {MAX_MESSAGE_INPUT_LENGTH}
          </span>
        </div>
      </div>
    </div>
  );
}
