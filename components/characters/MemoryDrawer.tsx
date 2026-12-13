"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import * as React from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";
import { MAX_MEMORY_CONTENT_LENGTH } from "@/config/constants";
import { getDb } from "@/lib/database/db";
import {
  addCharacterMemory,
  clearMemoriesForCharacter,
  deleteCharacterMemory,
  updateCharacter,
  updateCharacterMemory,
} from "@/lib/database/repository";
import { containsSensitivePersonalInfo } from "@/lib/security/sanitize";
import type { Character, CharacterMemory } from "@/types/domain";

interface MemoryDrawerProps {
  character: Character | null;
  open: boolean;
  onClose: () => void;
}

const CATEGORY_LABELS: Record<CharacterMemory["category"], string> = {
  preference: "Preference",
  fact: "Personal detail",
  "shared-moment": "Shared moment",
  boundary: "Boundary",
};

export function MemoryDrawer({ character, open, onClose }: MemoryDrawerProps) {
  const { pushToast } = useToast();
  const [newContent, setNewContent] = React.useState("");
  const [newCategory, setNewCategory] =
    React.useState<CharacterMemory["category"]>("preference");
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editText, setEditText] = React.useState("");
  const [confirmClear, setConfirmClear] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const memories = useLiveQuery(async () => {
    if (!character) return [];
    const db = getDb();
    return db.memories
      .where("[characterId+createdAt]")
      .between([character.id, -Infinity], [character.id, Infinity])
      .reverse()
      .toArray();
  }, [character?.id]);

  if (!character) return null;

  const list = memories ?? [];

  const handleToggleMemory = async (enabled: boolean) => {
    await updateCharacter(character.id, { memoryEnabled: enabled });
    pushToast(
      enabled
        ? `Memory enabled for ${character.name}.`
        : `Memory paused for ${character.name}.`,
      "neutral"
    );
  };

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = newContent.trim();
    if (!trimmed) {
      setError("Enter a detail to remember.");
      return;
    }
    if (containsSensitivePersonalInfo(trimmed)) {
      setError(
        "Avoid storing sensitive data such as email addresses, phone numbers, street addresses, or passwords."
      );
      return;
    }

    try {
      await addCharacterMemory({
        characterId: character.id,
        content: trimmed,
        category: newCategory,
        source: "user",
        approved: true,
      });
      setNewContent("");
      pushToast("Saved to character memory.", "success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save memory.");
    }
  };

  const handleSaveEdit = async (id: string) => {
    const trimmed = editText.trim();
    if (!trimmed) return;
    if (containsSensitivePersonalInfo(trimmed)) {
      setError("Sensitive personal info cannot be stored in memory.");
      return;
    }
    await updateCharacterMemory(id, { content: trimmed });
    setEditingId(null);
    setEditText("");
  };

  const handleClearAll = async () => {
    await clearMemoriesForCharacter(character.id);
    setConfirmClear(false);
    pushToast(`Cleared all memories for ${character.name}.`, "neutral");
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`${character.name}’s Memory`}
      description={`Independent memory scoped strictly to ${character.name}. Sensitive personal info is filtered automatically.`}
      maxWidthClass="max-w-xl"
    >
      <div className="max-h-[72dvh] space-y-5 overflow-y-auto pr-1">
        <div className="rounded-xl border border-hairline bg-page px-4 py-2">
          <Switch
            checked={character.memoryEnabled}
            onCheckedChange={handleToggleMemory}
            label="Remember conversation details"
            description="Uses recent context, a rolling summary, and items below within your token budget."
          />
        </div>

        <form onSubmit={handleAddMemory} className="space-y-2.5">
          <label
            htmlFor="new-memory-input"
            className="block text-[13px] font-medium text-ink-secondary"
          >
            Add a memory for {character.name}
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="new-memory-input"
              type="text"
              value={newContent}
              maxLength={MAX_MEMORY_CONTENT_LENGTH}
              onChange={(e) => {
                setError(null);
                setNewContent(e.target.value);
              }}
              placeholder="e.g. Prefers jasmine tea over coffee"
              className="h-10 flex-1 rounded-lg border border-hairline-strong bg-page px-3 text-[14px] text-ink placeholder:text-ink-muted focus:border-teal dark:focus:border-salmon focus:outline-none"
            />
            <select
              aria-label="Memory category"
              value={newCategory}
              onChange={(e) =>
                setNewCategory(e.target.value as CharacterMemory["category"])
              }
              className="h-10 rounded-lg border border-hairline-strong bg-page px-3 text-[13px] text-ink focus:border-teal dark:focus:border-salmon focus:outline-none"
            >
              {(Object.keys(CATEGORY_LABELS) as CharacterMemory["category"][]).map(
                (cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                )
              )}
            </select>
            <Button
              type="submit"
              variant="primary"
              className="h-10 dark:bg-salmon dark:text-salmon-fg dark:hover:bg-salmon-hover"
            >
              <Plus className="h-4 w-4" strokeWidth={1.5} />
              <span>Add</span>
            </Button>
          </div>
          {error ? (
            <p role="alert" className="text-[13px] text-negative">
              {error}
            </p>
          ) : null}
        </form>

        {character.rollingSummary ? (
          <div className="rounded-xl border border-hairline bg-page p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-ink-muted">
                Rolling summary
              </span>
              <button
                type="button"
                onClick={() => updateCharacter(character.id, { rollingSummary: "" })}
                className="text-[12px] text-ink-muted hover:text-negative cursor-pointer"
              >
                Clear summary
              </button>
            </div>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink-secondary">
              {character.rollingSummary}
            </p>
          </div>
        ) : null}

        <div>
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-ink-secondary">
              Saved items ({list.length})
            </span>
            {list.length > 0 ? (
              confirmClear ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="text-[12px] font-medium text-negative hover:underline cursor-pointer"
                  >
                    Confirm clear all
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="text-[12px] text-ink-muted hover:text-ink cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="text-[12px] text-ink-muted hover:text-negative cursor-pointer"
                >
                  Clear all memories
                </button>
              )
            ) : null}
          </div>

          {list.length === 0 ? (
            <p className="mt-3 rounded-xl border border-hairline bg-page p-4 text-[13px] text-ink-muted">
              No saved memories yet for {character.name}. Preferences you share in chat or add above appear here.
            </p>
          ) : (
            <ul className="mt-2.5 space-y-2">
              {list.map((mem) => {
                const isEditing = editingId === mem.id;
                return (
                  <li
                    key={mem.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-hairline bg-page p-3"
                  >
                    {isEditing ? (
                      <div className="flex flex-1 items-center gap-2">
                        <input
                          type="text"
                          value={editText}
                          maxLength={MAX_MEMORY_CONTENT_LENGTH}
                          onChange={(e) => setEditText(e.target.value)}
                          aria-label="Edit memory text"
                          className="h-9 flex-1 rounded-lg border border-hairline-strong bg-surface px-2.5 text-[13px] text-ink focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(mem.id)}
                          aria-label="Save memory edit"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-positive hover:bg-raised cursor-pointer"
                        >
                          <Check className="h-4 w-4" strokeWidth={1.5} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label="Cancel memory edit"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-raised cursor-pointer"
                        >
                          <X className="h-4 w-4" strokeWidth={1.5} />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] leading-snug text-ink">
                            {mem.content}
                          </p>
                          <div className="mt-1 flex items-center gap-2 text-[12px] text-ink-muted">
                            <span>{CATEGORY_LABELS[mem.category]}</span>
                            <span>·</span>
                            <span>
                              {mem.source === "extracted" ? "Auto-noted" : "Manual"}
                            </span>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(mem.id);
                              setEditText(mem.content);
                            }}
                            aria-label="Edit memory"
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-raised hover:text-ink cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteCharacterMemory(mem.id)}
                            aria-label="Delete memory"
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-raised hover:text-negative cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </button>
                        </div>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </Dialog>
  );
}
