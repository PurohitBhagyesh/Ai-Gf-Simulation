"use client";

import { Trash2 } from "lucide-react";
import * as React from "react";
import { CharacterAvatar } from "@/components/characters/CharacterAvatar";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/Toast";
import {
  AVATAR_STYLES,
  CONVERSATION_STYLES,
  MAX_CHARACTER_NAME_LENGTH,
  MAX_CUSTOM_PERSONALITY_LENGTH,
  RESPONSE_LENGTH_CONFIG,
  SUPPORTED_LANGUAGES,
  VOICE_PRESETS,
} from "@/config/constants";
import {
  PARTNER_TYPES,
  PERSONALITIES,
  computeInitials,
} from "@/config/characters";
import {
  deleteCharacterAndData,
  updateCharacter,
} from "@/lib/database/repository";
import { characterNameSchema } from "@/lib/validation/schemas";
import type {
  AvatarStyleId,
  Character,
  ConversationStyle,
  PartnerTypeId,
  PersonalityId,
  ResponseLength,
  VoicePresetId,
} from "@/types/domain";

interface CharacterEditDialogProps {
  character: Character | null;
  open: boolean;
  onClose: () => void;
  onDeleted?: (deletedId: string) => void;
}

function CharacterEditForm({
  character,
  onClose,
  onDeleted,
}: {
  character: Character;
  onClose: () => void;
  onDeleted?: (deletedId: string) => void;
}) {
  const { pushToast } = useToast();
  const [name, setName] = React.useState(character.name);
  const [partnerType, setPartnerType] = React.useState<PartnerTypeId>(
    character.partnerType
  );
  const [personality, setPersonality] = React.useState<PersonalityId>(
    character.personality
  );
  const [customPersonality, setCustomPersonality] = React.useState(
    character.customPersonality ?? ""
  );
  const [avatarStyleId, setAvatarStyleId] = React.useState<AvatarStyleId>(
    character.avatar.styleId
  );
  const [voicePreference, setVoicePreference] = React.useState<VoicePresetId>(
    character.voicePreference
  );
  const [language, setLanguage] = React.useState(character.language);
  const [conversationStyle, setConversationStyle] =
    React.useState<ConversationStyle>(character.conversationStyle);
  const [responseLength, setResponseLength] = React.useState<ResponseLength>(
    character.responseLength
  );
  const [confirmingDelete, setConfirmingDelete] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsedName = characterNameSchema.safeParse(name);
    if (!parsedName.success) {
      setError(parsedName.error.issues[0]?.message ?? "Please enter a valid name.");
      return;
    }
    if (personality === "custom" && !customPersonality.trim()) {
      setError("Describe your custom personality notes.");
      return;
    }

    setSaving(true);
    try {
      await updateCharacter(character.id, {
        name: parsedName.data,
        partnerType,
        personality,
        customPersonality:
          personality === "custom" ? customPersonality.trim() : undefined,
        avatar: {
          styleId: avatarStyleId,
          initials: computeInitials(parsedName.data),
        },
        voicePreference,
        language,
        conversationStyle,
        responseLength,
      });
      pushToast(`Updated ${parsedName.data}.`, "success");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save changes.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await deleteCharacterAndData(character.id);
      pushToast(`Deleted ${character.name} and their local data.`, "neutral");
      onClose();
      onDeleted?.(character.id);
    } catch {
      setError("Failed to delete character.");
      setSaving(false);
    }
  };

  if (confirmingDelete) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-negative/30 bg-page p-4">
          <p className="text-[14px] font-medium text-ink">
            Permanently delete {character.name}?
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-ink-secondary">
            This removes {character.name}, their entire conversation history, and all saved memories from your browser. This cannot be undone.
          </p>
        </div>
        <div className="flex justify-end gap-2">
          <Button
            variant="secondary"
            onClick={() => setConfirmingDelete(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDelete} disabled={saving}>
            {saving ? "Deleting" : "Delete Permanently"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="max-h-[70dvh] space-y-4 overflow-y-auto pr-1">
      <div className="flex items-center gap-4">
        <CharacterAvatar
          avatar={{
            styleId: avatarStyleId,
            initials: computeInitials(name || character.name),
          }}
          name={name || character.name}
          size="lg"
        />
        <div className="flex-1">
          <label
            htmlFor="edit-char-name"
            className="block text-[13px] font-medium text-ink-secondary"
          >
            Name
          </label>
          <input
            id="edit-char-name"
            type="text"
            value={name}
            maxLength={MAX_CHARACTER_NAME_LENGTH}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 h-10 w-full rounded-lg border border-hairline-strong bg-page px-3 text-[14px] text-ink focus:border-teal dark:focus:border-salmon focus:outline-none"
          />
        </div>
      </div>

      <div>
        <span className="block text-[13px] font-medium text-ink-secondary">
          Avatar palette
        </span>
        <div className="mt-2 flex flex-wrap gap-2">
          {(Object.keys(AVATAR_STYLES) as AvatarStyleId[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setAvatarStyleId(id)}
              className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[12px] cursor-pointer ${
                avatarStyleId === id
                  ? "border-teal bg-raised text-ink dark:border-salmon"
                  : "border-hairline bg-page text-ink-secondary hover:bg-raised/60"
              }`}
            >
              <CharacterAvatar
                avatar={{
                  styleId: id,
                  initials: computeInitials(name || character.name),
                }}
                name={name || character.name}
                size="sm"
              />
              <span>{AVATAR_STYLES[id].label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="edit-partner-type"
            className="block text-[13px] font-medium text-ink-secondary"
          >
            Partner type
          </label>
          <select
            id="edit-partner-type"
            value={partnerType}
            onChange={(e) => setPartnerType(e.target.value as PartnerTypeId)}
            className="mt-1 h-10 w-full rounded-lg border border-hairline-strong bg-page px-3 text-[14px] text-ink focus:border-teal dark:focus:border-salmon focus:outline-none"
          >
            <optgroup label="Realistic partners">
              {PARTNER_TYPES.filter((p) => p.category === "realistic").map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Fantasy partners">
              {PARTNER_TYPES.filter((p) => p.category === "fantasy").map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        <div>
          <label
            htmlFor="edit-personality"
            className="block text-[13px] font-medium text-ink-secondary"
          >
            Personality
          </label>
          <select
            id="edit-personality"
            value={personality}
            onChange={(e) => setPersonality(e.target.value as PersonalityId)}
            className="mt-1 h-10 w-full rounded-lg border border-hairline-strong bg-page px-3 text-[14px] text-ink focus:border-teal dark:focus:border-salmon focus:outline-none"
          >
            {PERSONALITIES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {personality === "custom" ? (
        <div>
          <label
            htmlFor="edit-custom-personality"
            className="block text-[13px] font-medium text-ink-secondary"
          >
            Custom personality notes
          </label>
          <textarea
            id="edit-custom-personality"
            rows={3}
            maxLength={MAX_CUSTOM_PERSONALITY_LENGTH}
            value={customPersonality}
            onChange={(e) => setCustomPersonality(e.target.value)}
            className="mt-1 w-full rounded-lg border border-hairline-strong bg-page p-2.5 text-[14px] text-ink focus:border-teal dark:focus:border-salmon focus:outline-none"
          />
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="edit-voice"
            className="block text-[13px] font-medium text-ink-secondary"
          >
            Voice preference
          </label>
          <select
            id="edit-voice"
            value={voicePreference}
            onChange={(e) => setVoicePreference(e.target.value as VoicePresetId)}
            className="mt-1 h-10 w-full rounded-lg border border-hairline-strong bg-page px-3 text-[14px] text-ink focus:border-teal dark:focus:border-salmon focus:outline-none"
          >
            {VOICE_PRESETS.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="edit-language"
            className="block text-[13px] font-medium text-ink-secondary"
          >
            Language
          </label>
          <select
            id="edit-language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="mt-1 h-10 w-full rounded-lg border border-hairline-strong bg-page px-3 text-[14px] text-ink focus:border-teal dark:focus:border-salmon focus:outline-none"
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="edit-style"
            className="block text-[13px] font-medium text-ink-secondary"
          >
            Conversation style
          </label>
          <select
            id="edit-style"
            value={conversationStyle}
            onChange={(e) =>
              setConversationStyle(e.target.value as ConversationStyle)
            }
            className="mt-1 h-10 w-full rounded-lg border border-hairline-strong bg-page px-3 text-[14px] text-ink focus:border-teal dark:focus:border-salmon focus:outline-none"
          >
            {CONVERSATION_STYLES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="edit-length"
            className="block text-[13px] font-medium text-ink-secondary"
          >
            Response length
          </label>
          <select
            id="edit-length"
            value={responseLength}
            onChange={(e) =>
              setResponseLength(e.target.value as ResponseLength)
            }
            className="mt-1 h-10 w-full rounded-lg border border-hairline-strong bg-page px-3 text-[14px] text-ink focus:border-teal dark:focus:border-salmon focus:outline-none"
          >
            {(Object.keys(RESPONSE_LENGTH_CONFIG) as ResponseLength[]).map(
              (key) => (
                <option key={key} value={key}>
                  {RESPONSE_LENGTH_CONFIG[key].label}
                </option>
              )
            )}
          </select>
        </div>
      </div>

      {error ? (
        <p role="alert" className="text-[13px] text-negative">
          {error}
        </p>
      ) : null}

      <div className="flex items-center justify-between border-t border-hairline pt-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setConfirmingDelete(true)}
          className="text-negative hover:bg-negative/10 hover:text-negative"
        >
          <Trash2 className="h-4 w-4" strokeWidth={1.5} />
          <span>Delete character</span>
        </Button>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={saving}
            className="dark:bg-salmon dark:text-salmon-fg dark:hover:bg-salmon-hover"
          >
            {saving ? "Saving" : "Save changes"}
          </Button>
        </div>
      </div>
    </form>
  );
}

export function CharacterEditDialog({
  character,
  open,
  onClose,
  onDeleted,
}: CharacterEditDialogProps) {
  if (!character) return null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`Edit ${character.name}`}
      description="Changes apply immediately to future replies and voice sessions."
      maxWidthClass="max-w-xl"
    >
      {open ? (
        <CharacterEditForm
          key={`${character.id}-${character.lastInteractionAt}`}
          character={character}
          onClose={onClose}
          onDeleted={onDeleted}
        />
      ) : null}
    </Dialog>
  );
}
