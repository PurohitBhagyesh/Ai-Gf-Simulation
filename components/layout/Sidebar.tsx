"use client";

import {
  BookOpen,
  Info,
  Monitor,
  Moon,
  PanelLeftClose,
  Plus,
  Settings,
  Shield,
  Sun,
  X,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { CharacterAvatar } from "@/components/characters/CharacterAvatar";
import { useThemeSettings } from "@/components/layout/ThemeProvider";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { APP_NAME, APP_TAGLINE, MAX_CHARACTERS } from "@/config/constants";
import { getPersonalityMeta } from "@/config/characters";
import type { CharacterWithPreview } from "@/hooks/useCharacters";

interface SidebarProps {
  items: CharacterWithPreview[];
  activeCharacterId: string | null;
  onSelectCharacter: (id: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function BrandMark() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="2"
        y="2"
        width="20"
        height="20"
        rx="6"
        className="fill-teal dark:fill-salmon"
      />
      <circle
        cx="12"
        cy="12"
        r="4"
        className="fill-salmon dark:fill-salmon-fg"
      />
    </svg>
  );
}

export function Sidebar({
  items,
  activeCharacterId,
  onSelectCharacter,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const { settings, cycleTheme } = useThemeSettings();
  const [aboutOpen, setAboutOpen] = React.useState(false);

  const canCreate = items.length < MAX_CHARACTERS;
  const ThemeIcon =
    settings.theme === "dark"
      ? Moon
      : settings.theme === "light"
        ? Sun
        : Monitor;
  const themeLabel =
    settings.theme === "dark"
      ? "Dark"
      : settings.theme === "light"
        ? "Light"
        : "System";

  const sidebarBody = (isMobile: boolean) => (
    <div className="flex h-full flex-col bg-sidebar text-ink">
      <div className="flex h-14 items-center justify-between border-b border-hairline px-4">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-[15px] font-semibold tracking-tight text-ink"
        >
          <BrandMark />
          <span className="truncate">{APP_NAME}</span>
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-raised hover:text-ink cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-raised hover:text-ink cursor-pointer"
          >
            <PanelLeftClose className="h-4 w-4" strokeWidth={1.5} />
          </button>
        )}
      </div>

      <div className="p-4">
        {canCreate ? (
          <Link href="/create" onClick={isMobile ? onCloseMobile : undefined}>
            <Button
              variant="primary"
              className="w-full justify-start dark:bg-salmon dark:text-salmon-fg dark:hover:bg-salmon-hover"
            >
              <Plus className="h-4 w-4" strokeWidth={1.5} />
              <span>New Character</span>
            </Button>
          </Link>
        ) : (
          <Button
            variant="secondary"
            disabled
            title="Maximum 3 characters reached. Delete one to create a replacement."
            className="w-full justify-start"
          >
            <Plus className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span className="truncate">Character limit reached</span>
          </Button>
        )}

        <div className="mt-4 flex items-center justify-between px-1 text-[12px] text-ink-muted">
          <span>Characters</span>
          <span className="font-mono tabular-nums">
            {items.length} / {MAX_CHARACTERS}
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-4">
        {items.length === 0 ? (
          <div className="rounded-xl border border-hairline bg-surface/60 p-3.5 text-[13px] text-ink-muted">
            No characters created yet.
          </div>
        ) : (
          <ul className="space-y-1" role="list">
            {items.map(({ character, lastMessage }) => {
              const active = character.id === activeCharacterId;
              const personality = getPersonalityMeta(character.personality);
              const preview = lastMessage?.content
                ? lastMessage.content.replace(/\s+/g, " ").trim()
                : "No messages yet";

              return (
                <li key={character.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCharacter(character.id);
                      if (isMobile) onCloseMobile();
                    }}
                    aria-current={active ? "page" : undefined}
                    className={`flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      active
                        ? "border-hairline-strong bg-surface text-ink"
                        : "border-transparent text-ink-secondary hover:bg-raised/70 hover:text-ink"
                    }`}
                  >
                    <CharacterAvatar
                      avatar={character.avatar}
                      name={character.name}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[14px] font-medium text-ink">
                          {character.name}
                        </span>
                        {active ? (
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 shrink-0 rounded-full bg-teal dark:bg-salmon"
                          />
                        ) : null}
                      </div>
                      <p className="truncate text-[12px] text-ink-muted">
                        {personality.label}
                      </p>
                      <p className="mt-1 truncate text-[12px] text-ink-secondary">
                        {preview}
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <nav
        aria-label="Application utilities"
        className="border-t border-hairline p-3 pb-safe"
      >
        <ul className="space-y-0.5">
          <li>
            <Link
              href="/settings"
              onClick={isMobile ? onCloseMobile : undefined}
              className="flex h-11 items-center gap-2.5 rounded-xl px-3 text-[14px] text-ink-secondary hover:bg-raised hover:text-ink transition-colors lg:h-9 lg:rounded-lg lg:px-2.5"
            >
              <Settings className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.5} />
              <span>Settings</span>
            </Link>
          </li>
          <li>
            <button
              type="button"
              onClick={() => void cycleTheme()}
              className="flex h-11 w-full items-center justify-between rounded-xl px-3 text-[14px] text-ink-secondary hover:bg-raised hover:text-ink transition-colors cursor-pointer lg:h-9 lg:rounded-lg lg:px-2.5"
            >
              <span className="flex items-center gap-2.5">
                <ThemeIcon className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.5} />
                <span>Appearance</span>
              </span>
              <span className="text-[12px] text-ink-muted">{themeLabel}</span>
            </button>
          </li>
          <li>
            <Link
              href="/guide"
              onClick={isMobile ? onCloseMobile : undefined}
              className="flex h-11 items-center gap-2.5 rounded-xl px-3 text-[14px] text-ink-secondary hover:bg-raised hover:text-ink transition-colors lg:h-9 lg:rounded-lg lg:px-2.5"
            >
              <BookOpen className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.5} />
              <span>How to Use</span>
            </Link>
          </li>
          <li>
            <Link
              href="/privacy"
              onClick={isMobile ? onCloseMobile : undefined}
              className="flex h-11 items-center gap-2.5 rounded-xl px-3 text-[14px] text-ink-secondary hover:bg-raised hover:text-ink transition-colors lg:h-9 lg:rounded-lg lg:px-2.5"
            >
              <Shield className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.5} />
              <span>Privacy</span>
            </Link>
          </li>
          <li>
            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              className="flex h-11 w-full items-center gap-2.5 rounded-xl px-3 text-[14px] text-ink-secondary hover:bg-raised hover:text-ink transition-colors cursor-pointer lg:h-9 lg:rounded-lg lg:px-2.5"
            >
              <Info className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.5} />
              <span>About</span>
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop persistent / collapsible sidebar */}
      <aside
        aria-label="Character sidebar"
        className={`hidden shrink-0 border-r border-hairline lg:block ${
          collapsed ? "lg:hidden" : "w-[288px]"
        }`}
      >
        {sidebarBody(false)}
      </aside>

      {/* Mobile slide-out drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside
            aria-label="Mobile navigation drawer"
            className="relative z-10 h-dvh w-[290px] max-w-[85vw] border-r border-hairline bg-sidebar"
          >
            {sidebarBody(true)}
          </aside>
        </div>
      ) : null}

      <Dialog
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        title={APP_NAME}
        description={APP_TAGLINE}
      >
        <div className="space-y-3 text-[14px] leading-relaxed text-ink-secondary">
          <p>
            AI GF Simulation is an interactive fictional AI character simulator powered by Google Gemini. Characters, memories, and conversations are stored locally in your browser via IndexedDB, while messages are transmitted securely through server-side routes to Google Gemini to generate responses.
          </p>
          <p>
            All characters are fictional AI simulations designed for creative and respectful interaction—not real human relationships.
          </p>
          <div className="rounded-xl border border-hairline bg-page p-3.5 text-[13px]">
            <p className="font-medium text-ink">Credits & Author</p>
            <p className="mt-1 text-ink-secondary">
              Built by Purohit Bhagyesh · Design system informed by Unslop (Damir Sokolovsky, CC BY 4.0).
            </p>
          </div>
          <div className="flex justify-end pt-2">
            <Button variant="primary" onClick={() => setAboutOpen(false)}>
              Close
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
