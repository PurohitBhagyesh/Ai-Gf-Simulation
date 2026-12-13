"use client";

import {
  AudioLines,
  Brain,
  Download,
  Menu,
  MoreVertical,
  PanelLeftOpen,
  Pencil,
  Search,
  Trash2,
  X,
} from "lucide-react";
import * as React from "react";
import { CharacterAvatar } from "@/components/characters/CharacterAvatar";
import { Button } from "@/components/ui/Button";
import { getPartnerTypeMeta, getPersonalityMeta } from "@/config/characters";
import type { Character, UsageQuotaInfo } from "@/types/domain";

interface ChatHeaderProps {
  character: Character;
  quota: UsageQuotaInfo;
  sidebarCollapsed: boolean;
  searchOpen: boolean;
  searchQuery: string;
  onToggleMobileDrawer: () => void;
  onExpandSidebar: () => void;
  onOpenVoice: () => void;
  onOpenEdit: () => void;
  onOpenMemory: () => void;
  onExportJson: () => void;
  onExportMarkdown: () => void;
  onClearChat: () => void;
  onDeleteCharacter: () => void;
  onToggleSearch: () => void;
  onSearchChange: (q: string) => void;
}

export function ChatHeader({
  character,
  quota,
  sidebarCollapsed,
  searchOpen,
  searchQuery,
  onToggleMobileDrawer,
  onExpandSidebar,
  onOpenVoice,
  onOpenEdit,
  onOpenMemory,
  onExportJson,
  onExportMarkdown,
  onClearChat,
  onDeleteCharacter,
  onToggleSearch,
  onSearchChange,
}: ChatHeaderProps) {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement | null>(null);

  const partner = getPartnerTypeMeta(character.partnerType);
  const personality = getPersonalityMeta(character.personality);

  React.useEffect(() => {
    if (!menuOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, [menuOpen]);

  return (
    <header className="border-b border-hairline bg-page">
      <div className="flex min-h-14 items-center justify-between gap-2 px-3 py-2 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleMobileDrawer}
            aria-label="Open character drawer"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-hairline bg-surface text-ink shadow-(--shadow-subtle) hover:bg-raised active:scale-[0.97] transition-[background-color,transform] lg:hidden cursor-pointer"
          >
            <Menu className="h-4 w-4" strokeWidth={1.75} />
          </button>

          {sidebarCollapsed ? (
            <button
              type="button"
              onClick={onExpandSidebar}
              aria-label="Expand sidebar"
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-secondary hover:bg-raised hover:text-ink lg:flex cursor-pointer"
            >
              <PanelLeftOpen className="h-4 w-4" strokeWidth={1.5} />
            </button>
          ) : null}

          <CharacterAvatar
            avatar={character.avatar}
            name={character.name}
            size="sm"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-[15px] font-semibold text-ink">
                {character.name}
              </h1>
              <span className="hidden rounded border border-hairline px-1.5 py-0.5 text-[11px] text-ink-muted sm:inline-block">
                Fictional AI
              </span>
            </div>
            <p className="truncate text-[12px] text-ink-muted">
              {partner.label} · {personality.label}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <span
            title="Remaining daily AI requests across all characters"
            className="hidden rounded-lg border border-hairline bg-surface px-2.5 py-1 font-mono text-[12px] tabular-nums text-ink-secondary sm:inline-block"
          >
            {quota.remaining} / {quota.limit} left
          </span>

          <Button
            variant="secondary"
            size="sm"
            onClick={onToggleSearch}
            aria-label={searchOpen ? "Close conversation search" : "Search conversation"}
            aria-expanded={searchOpen}
            className="h-10 w-10 rounded-xl p-0 sm:h-9 sm:w-auto sm:px-2.5"
          >
            <Search className="h-4 w-4" strokeWidth={1.5} />
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={onOpenVoice}
            className="h-10 rounded-xl px-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] dark:bg-salmon dark:text-salmon-fg dark:hover:bg-salmon-hover sm:h-9"
          >
            <AudioLines className="h-4 w-4" strokeWidth={1.75} />
            <span className="hidden min-[380px]:inline">Voice</span>
          </Button>

          <div ref={menuRef} className="relative">
            <Button
              variant="secondary"
              size="icon"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Character options"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="h-10 w-10 rounded-xl sm:h-9 sm:w-9"
            >
              <MoreVertical className="h-4 w-4" strokeWidth={1.5} />
            </Button>

            {menuOpen ? (
              <div
                role="menu"
                className="absolute right-0 z-30 mt-2 w-56 rounded-xl border border-hairline bg-surface p-1.5 shadow-(--shadow-floating)"
              >
                <div className="border-b border-hairline px-2.5 py-1.5 text-[11px] text-ink-muted sm:hidden">
                  Daily requests:{" "}
                  <span className="font-mono tabular-nums text-ink">
                    {quota.remaining} / {quota.limit}
                  </span>
                </div>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenEdit();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] text-ink hover:bg-raised cursor-pointer"
                >
                  <Pencil className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
                  <span>Edit character</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenMemory();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] text-ink hover:bg-raised cursor-pointer"
                >
                  <Brain className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
                  <span>Memory manager</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onExportMarkdown();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] text-ink hover:bg-raised cursor-pointer"
                >
                  <Download className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
                  <span>Export chat (Markdown)</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onExportJson();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] text-ink hover:bg-raised cursor-pointer"
                >
                  <Download className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
                  <span>Export chat (JSON)</span>
                </button>

                <div className="my-1 border-t border-hairline" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onClearChat();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] text-ink hover:bg-raised cursor-pointer"
                >
                  <X className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
                  <span>Clear conversation</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onDeleteCharacter();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] text-negative hover:bg-negative/10 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                  <span>Delete character</span>
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {searchOpen ? (
        <div className="border-t border-hairline bg-surface px-4 py-2 sm:px-5">
          <div className="mx-auto flex max-w-3xl items-center gap-2">
            <Search className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.5} />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search messages in this conversation"
              aria-label="Search conversation"
              autoFocus
              className="h-8 flex-1 bg-transparent text-[16px] text-ink placeholder:text-ink-muted focus:outline-none sm:text-[14px]"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="text-[12px] text-ink-muted hover:text-ink cursor-pointer"
              >
                Clear
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </header>
  );
}
