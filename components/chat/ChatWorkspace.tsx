"use client";

import { ArrowDown, Plus } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import * as React from "react";
import { CharacterEditDialog } from "@/components/characters/CharacterEditDialog";
import { MemoryDrawer } from "@/components/characters/MemoryDrawer";
import { ChatHeader } from "@/components/chat/ChatHeader";
import { ConversationStarters } from "@/components/chat/ConversationStarters";
import { MessageBubble } from "@/components/chat/MessageBubble";
import { MessageComposer } from "@/components/chat/MessageComposer";
import { OfflineBanner } from "@/components/layout/OfflineBanner";
import { Sidebar } from "@/components/layout/Sidebar";
import { useThemeSettings } from "@/components/layout/ThemeProvider";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { SketchBackdrop } from "@/components/ui/SketchBackdrop";
import { useToast } from "@/components/ui/Toast";
import { useCharacters } from "@/hooks/useCharacters";
import { useChat } from "@/hooks/useChat";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useUsage } from "@/hooks/useUsage";
import { speakText, stopSpeaking } from "@/lib/audio/speech-fallback";
import {
  clearConversationForCharacter,
  deleteCharacterAndData,
  getMemoriesForCharacter,
} from "@/lib/database/repository";
import { safeFilename } from "@/lib/security/sanitize";
import type { ChatMessage } from "@/types/domain";

const VoiceOverlay = dynamic(
  () => import("@/components/voice/VoiceOverlay").then((m) => m.VoiceOverlay),
  { ssr: false }
);

function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function ChatWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { pushToast } = useToast();
  const { settings } = useThemeSettings();
  const online = useOnlineStatus();
  const { items, characters, isLoaded } = useCharacters();
  const { quota, setQuota, resetCountdown } = useUsage();

  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [editOpen, setEditOpen] = React.useState(false);
  const [memoryOpen, setMemoryOpen] = React.useState(false);
  const [voiceOpen, setVoiceOpen] = React.useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = React.useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = React.useState(false);
  const [speakingMessageId, setSpeakingMessageId] = React.useState<string | null>(
    null
  );
  const [showScrollBottom, setShowScrollBottom] = React.useState(false);

  const scrollContainerRef = React.useRef<HTMLDivElement | null>(null);
  const isAtBottomRef = React.useRef(true);

  const paramCharId = searchParams.get("character");

  const activeCharacter = React.useMemo(() => {
    if (!isLoaded || characters.length === 0) return null;
    if (paramCharId) {
      const matched = characters.find((c) => c.id === paramCharId);
      if (matched) return matched;
    }
    if (selectedId) {
      const selected = characters.find((c) => c.id === selectedId);
      if (selected) return selected;
    }
    return characters[0] ?? null;
  }, [isLoaded, characters, paramCharId, selectedId]);

  const handleAssistantCompleted = React.useCallback(
    (replyText: string) => {
      if (!activeCharacter || !settings.autoVoicePlayback || voiceOpen) return;
      speakText({
        text: replyText,
        voicePreset: activeCharacter.voicePreference,
        language: activeCharacter.language,
        volume: settings.volume,
        speed: settings.speechSpeed,
      });
    },
    [activeCharacter, settings.autoVoicePlayback, settings.speechSpeed, settings.volume, voiceOpen]
  );

  const {
    messages,
    isStreaming,
    sendUserMessage,
    editAndResend,
    regenerateAssistant,
    stopGeneration,
  } = useChat({
    character: activeCharacter,
    onQuotaUpdate: setQuota,
    onAssistantCompleted: handleAssistantCompleted,
  });

  const lastMessageContent = messages[messages.length - 1]?.content;
  const activeCharacterId = activeCharacter?.id;

  React.useEffect(() => {
    return () => stopSpeaking();
  }, [activeCharacterId]);

  // Smart auto-scroll: only stick to bottom if user is already at bottom
  React.useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || !isAtBottomRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length, lastMessageContent]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    const atBottom = distance <= 80;
    isAtBottomRef.current = atBottom;
    setShowScrollBottom(!atBottom);
  };

  const scrollToBottom = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    isAtBottomRef.current = true;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    setShowScrollBottom(false);
  };

  const filteredMessages = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter((m) => m.content.toLowerCase().includes(q));
  }, [messages, searchQuery]);

  const latestAssistantId = React.useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i]?.role === "assistant") {
        return messages[i]?.id ?? null;
      }
    }
    return null;
  }, [messages]);

  const handleSelectCharacter = (id: string) => {
    if (isStreaming) {
      stopGeneration();
    }
    stopSpeaking();
    setSpeakingMessageId(null);
    setSelectedId(id);
    setSearchOpen(false);
    setSearchQuery("");
    isAtBottomRef.current = true;
    router.replace(`/chat?character=${encodeURIComponent(id)}`);
  };

  const handleCopyMessage = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      pushToast("Message copied.", "success");
    } catch {
      pushToast("Could not access clipboard.", "error");
    }
  };

  const handleToggleSpeak = (msg: ChatMessage) => {
    if (!activeCharacter) return;
    if (speakingMessageId === msg.id) {
      stopSpeaking();
      setSpeakingMessageId(null);
      return;
    }
    setSpeakingMessageId(msg.id);
    speakText({
      text: msg.content,
      voicePreset: activeCharacter.voicePreference,
      language: activeCharacter.language,
      volume: settings.volume,
      speed: settings.speechSpeed,
      onEnd: () => setSpeakingMessageId(null),
      onError: () => setSpeakingMessageId(null),
    });
  };

  const handleExportMarkdown = () => {
    if (!activeCharacter) return;
    const lines = [
      `# Conversation with ${activeCharacter.name}`,
      `Exported: ${new Date().toISOString()}`,
      "",
      ...messages.map((m) => {
        const who = m.role === "user" ? "You" : activeCharacter.name;
        const time = new Date(m.createdAt).toLocaleString();
        return `### ${who} (${time})\n\n${m.content}\n`;
      }),
    ];
    downloadTextFile(
      `${safeFilename(activeCharacter.name)}-chat.md`,
      lines.join("\n"),
      "text/markdown;charset=utf-8"
    );
    pushToast("Exported conversation as Markdown.", "success");
  };

  const handleExportJson = async () => {
    if (!activeCharacter) return;
    const memories = await getMemoriesForCharacter(activeCharacter.id);
    const payload = {
      character: activeCharacter,
      memories,
      messages,
      exportedAt: Date.now(),
    };
    downloadTextFile(
      `${safeFilename(activeCharacter.name)}-chat.json`,
      JSON.stringify(payload, null, 2),
      "application/json;charset=utf-8"
    );
    pushToast("Exported conversation as JSON.", "success");
  };

  const handleConfirmClearChat = async () => {
    if (!activeCharacter) return;
    await clearConversationForCharacter(activeCharacter.id);
    setConfirmClearOpen(false);
    pushToast(`Cleared conversation with ${activeCharacter.name}.`, "neutral");
  };

  const handleConfirmDeleteCharacter = async () => {
    if (!activeCharacter) return;
    const deletedName = activeCharacter.name;
    await deleteCharacterAndData(activeCharacter.id);
    setConfirmDeleteOpen(false);
    pushToast(`Deleted ${deletedName}.`, "neutral");
  };

  const dailyLimitReached = quota.remaining <= 0;
  const composerDisabled = !online || dailyLimitReached;
  const composerDisabledReason = !online
    ? "Offline mode — reconnect to send messages."
    : dailyLimitReached
      ? `Daily limit of ${quota.limit} messages reached. Resets in ${resetCountdown}.`
      : undefined;

  if (!isLoaded) {
    return (
      <div className="flex h-dvh items-center justify-center bg-page text-[14px] text-ink-muted">
        Loading workspace
      </div>
    );
  }

  if (characters.length === 0) {
    return (
      <div className="flex h-dvh w-full overflow-hidden bg-page">
        <Sidebar
          items={items}
          activeCharacterId={null}
          onSelectCharacter={handleSelectCharacter}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />
        <main
          id="main-content"
          className="relative flex min-w-0 flex-1 flex-col items-center justify-center px-6 text-center"
        >
          <SketchBackdrop variant="workspace" />
          <div className="relative z-10 flex flex-col items-center">
            <h1 className="font-serif text-[32px] font-normal text-ink">
              Create your first character
            </h1>
            <p className="mt-2 max-w-md text-[14px] leading-relaxed text-ink-secondary">
              You do not have any fictional characters saved locally yet. Create one in three quick steps to start chatting or using voice mode.
            </p>
            <div className="mt-6 flex gap-3">
              <Link href="/create">
                <Button
                  variant="primary"
                  size="lg"
                  className="dark:bg-salmon dark:text-salmon-fg dark:hover:bg-salmon-hover"
                >
                  <Plus className="h-4 w-4" strokeWidth={1.5} />
                  <span>Create Character</span>
                </Button>
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-page">
      <Sidebar
        items={items}
        activeCharacterId={activeCharacter?.id ?? null}
        onSelectCharacter={handleSelectCharacter}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <main
        id="main-content"
        className="relative flex min-w-0 flex-1 flex-col bg-page"
      >
        <OfflineBanner />

        {activeCharacter ? (
          <>
            <ChatHeader
              character={activeCharacter}
              quota={quota}
              sidebarCollapsed={sidebarCollapsed}
              searchOpen={searchOpen}
              searchQuery={searchQuery}
              onToggleMobileDrawer={() => setMobileOpen(true)}
              onExpandSidebar={() => setSidebarCollapsed(false)}
              onOpenVoice={() => {
                if (!online) {
                  pushToast(
                    "Voice mode requires an internet connection.",
                    "error"
                  );
                  return;
                }
                setVoiceOpen(true);
              }}
              onOpenEdit={() => setEditOpen(true)}
              onOpenMemory={() => setMemoryOpen(true)}
              onExportJson={handleExportJson}
              onExportMarkdown={handleExportMarkdown}
              onClearChat={() => setConfirmClearOpen(true)}
              onDeleteCharacter={() => setConfirmDeleteOpen(true)}
              onToggleSearch={() => {
                setSearchOpen((o) => {
                  if (o) setSearchQuery("");
                  return !o;
                });
              }}
              onSearchChange={setSearchQuery}
            />

            <div className="relative flex min-h-0 flex-1 flex-col">
              <SketchBackdrop variant="workspace" />
              <div
                ref={scrollContainerRef}
                onScroll={handleScroll}
                className="relative z-10 flex-1 overflow-y-auto px-4 py-6 sm:px-6"
              >
                <div className="mx-auto max-w-3xl space-y-5">
                {messages.length === 0 ? (
                  <ConversationStarters
                    character={activeCharacter}
                    disabled={composerDisabled || isStreaming}
                    onSelectStarter={(prompt) => {
                      isAtBottomRef.current = true;
                      void sendUserMessage(prompt);
                    }}
                  />
                ) : filteredMessages.length === 0 ? (
                  <p className="py-12 text-center text-[14px] text-ink-muted">
                    No messages matched “{searchQuery}”.
                  </p>
                ) : (
                  filteredMessages.map((msg) => (
                    <MessageBubble
                      key={msg.id}
                      message={msg}
                      character={activeCharacter}
                      isLatestAssistant={msg.id === latestAssistantId}
                      isSpeakingThis={speakingMessageId === msg.id}
                      disabledActions={isStreaming || composerDisabled}
                      onCopy={handleCopyMessage}
                      onToggleSpeak={handleToggleSpeak}
                      onEditUserMessage={(target, nextText) => {
                        isAtBottomRef.current = true;
                        void editAndResend(target, nextText);
                      }}
                      onRegenerate={(target) => {
                        isAtBottomRef.current = true;
                        void regenerateAssistant(target);
                      }}
                      onRetryFailed={(target) => {
                        isAtBottomRef.current = true;
                        void regenerateAssistant(target);
                      }}
                    />
                  ))
                )}
              </div>

              {showScrollBottom && messages.length > 0 ? (
                <div className="sticky bottom-3 flex justify-center pointer-events-none">
                  <button
                    type="button"
                    onClick={scrollToBottom}
                    aria-label="Scroll to latest messages"
                    className="pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-full border border-hairline-strong bg-surface px-3.5 text-[12px] font-medium text-ink shadow-(--shadow-floating) hover:bg-raised cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Latest</span>
                  </button>
                </div>
              ) : null}
              </div>
            </div>

            <MessageComposer
              characterName={activeCharacter.name}
              language={activeCharacter.language}
              isStreaming={isStreaming}
              disabled={composerDisabled}
              disabledReason={composerDisabledReason}
              onSend={(text) => {
                isAtBottomRef.current = true;
                void sendUserMessage(text);
              }}
              onStop={stopGeneration}
            />

            <CharacterEditDialog
              character={activeCharacter}
              open={editOpen}
              onClose={() => setEditOpen(false)}
            />

            <MemoryDrawer
              character={activeCharacter}
              open={memoryOpen}
              onClose={() => setMemoryOpen(false)}
            />

            {voiceOpen ? (
              <VoiceOverlay
                character={activeCharacter}
                open={voiceOpen}
                onClose={() => setVoiceOpen(false)}
                onQuotaUpdate={setQuota}
              />
            ) : null}

            <Dialog
              open={confirmClearOpen}
              onClose={() => setConfirmClearOpen(false)}
              title={`Clear conversation with ${activeCharacter.name}?`}
              description="This permanently deletes all saved chat messages for this character from your browser."
            >
              <div className="flex justify-end gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setConfirmClearOpen(false)}
                >
                  Cancel
                </Button>
                <Button variant="danger" onClick={handleConfirmClearChat}>
                  Clear Conversation
                </Button>
              </div>
            </Dialog>

            <Dialog
              open={confirmDeleteOpen}
              onClose={() => setConfirmDeleteOpen(false)}
              title={`Delete ${activeCharacter.name}?`}
              description="This permanently deletes this character, their chat history, and their memories from your browser."
            >
              <div className="flex justify-end gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setConfirmDeleteOpen(false)}
                >
                  Cancel
                </Button>
                <Button variant="danger" onClick={handleConfirmDeleteCharacter}>
                  Delete Character
                </Button>
              </div>
            </Dialog>
          </>
        ) : null}
      </main>
    </div>
  );
}
