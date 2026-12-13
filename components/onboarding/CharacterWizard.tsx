"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Shuffle,
  Volume2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { CharacterAvatar } from "@/components/characters/CharacterAvatar";
import { StepIndicator } from "@/components/onboarding/StepIndicator";
import { Button } from "@/components/ui/Button";
import { SketchBackdrop } from "@/components/ui/SketchBackdrop";
import { useToast } from "@/components/ui/Toast";
import {
  AVATAR_STYLES,
  CONVERSATION_STYLES,
  MAX_CHARACTERS,
  MAX_CHARACTER_NAME_LENGTH,
  MAX_CUSTOM_PERSONALITY_LENGTH,
  RESPONSE_LENGTH_CONFIG,
  SUPPORTED_LANGUAGES,
  VOICE_PRESETS,
} from "@/config/constants";
import {
  PARTNER_TYPES,
  PERSONALITIES,
  RANDOM_NAME_SUGGESTIONS,
  computeInitials,
  getPartnerTypeMeta,
  getPersonalityMeta,
  pickDefaultAvatarStyle,
} from "@/config/characters";
import { useThemeSettings } from "@/components/layout/ThemeProvider";
import { useCharacters } from "@/hooks/useCharacters";
import { speakText, stopSpeaking } from "@/lib/audio/speech-fallback";
import {
  clearWizardDraft,
  createCharacter,
  getWizardDraft,
  saveWizardDraft,
} from "@/lib/database/repository";
import { characterNameSchema } from "@/lib/validation/schemas";
import type {
  AvatarStyleId,
  ConversationStyle,
  PartnerTypeId,
  PersonalityId,
  ResponseLength,
  VoicePresetId,
} from "@/types/domain";

interface DraftState {
  step: 1 | 2 | 3;
  name: string;
  partnerType: PartnerTypeId | "";
  personality: PersonalityId | "";
  customPersonality: string;
  avatarStyleId: AvatarStyleId;
  language: string;
  voicePreference: VoicePresetId;
  conversationStyle: ConversationStyle;
  responseLength: ResponseLength;
}

export function CharacterWizard() {
  const router = useRouter();
  const { pushToast } = useToast();
  const { settings } = useThemeSettings();
  const { count, canCreateMore, isLoaded } = useCharacters();

  const [draft, setDraft] = React.useState<DraftState>({
    step: 1,
    name: "",
    partnerType: "",
    personality: "",
    customPersonality: "",
    avatarStyleId: "salmon-teal",
    language: settings.defaultLanguage || "English",
    voicePreference: settings.defaultVoice || "natural",
    conversationStyle: "warm",
    responseLength: settings.defaultResponseLength || "balanced",
  });
  const [hydratedDraft, setHydratedDraft] = React.useState(false);
  const [nameError, setNameError] = React.useState<string | null>(null);
  const [stepError, setStepError] = React.useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = React.useState(false);
  const [creating, setCreating] = React.useState(false);
  const [nameOffset, setNameOffset] = React.useState(0);
  const [avatarOverridden, setAvatarOverridden] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    getWizardDraft()
      .then((saved) => {
        if (!active || !saved) return;
        setDraft({
          step: saved.step,
          name: saved.name,
          partnerType: saved.partnerType,
          personality: saved.personality,
          customPersonality: saved.customPersonality,
          avatarStyleId: saved.avatarStyleId,
          language: saved.language,
          voicePreference: saved.voicePreference,
          conversationStyle: saved.conversationStyle,
          responseLength: saved.responseLength,
        });
      })
      .finally(() => {
        if (active) setHydratedDraft(true);
      });

    return () => {
      active = false;
      stopSpeaking();
    };
  }, []);

  React.useEffect(() => {
    if (!hydratedDraft) return;
    void saveWizardDraft(draft);
  }, [draft, hydratedDraft]);

  const trimmedName = draft.name.trim().replace(/\s+/g, " ");
  const previewInitials = computeInitials(trimmedName || "AI");
  const realisticTypes = PARTNER_TYPES.filter((p) => p.category === "realistic");
  const fantasyTypes = PARTNER_TYPES.filter((p) => p.category === "fantasy");

  const visibleSuggestions = React.useMemo(() => {
    const list: string[] = [];
    for (let i = 0; i < 6; i += 1) {
      list.push(
        RANDOM_NAME_SUGGESTIONS[(nameOffset + i) % RANDOM_NAME_SUGGESTIONS.length]
      );
    }
    return list;
  }, [nameOffset]);

  const handleNameChange = (value: string) => {
    setNameError(null);
    setDraft((prev) => ({
      ...prev,
      name: value,
      avatarStyleId: avatarOverridden
        ? prev.avatarStyleId
        : pickDefaultAvatarStyle(value.trim() || "AI"),
    }));
  };

  const handleContinue = () => {
    setStepError(null);
    if (draft.step === 1) {
      const parsed = characterNameSchema.safeParse(draft.name);
      if (!parsed.success) {
        setNameError(parsed.error.issues[0]?.message ?? "Please enter a valid name.");
        return;
      }
      setDraft((prev) => ({ ...prev, name: parsed.data, step: 2 }));
      return;
    }

    if (draft.step === 2) {
      if (!draft.partnerType) {
        setStepError("Select one partner type to continue.");
        return;
      }
      setDraft((prev) => ({ ...prev, step: 3 }));
    }
  };

  const handleBack = () => {
    setStepError(null);
    setNameError(null);
    setDraft((prev) => ({
      ...prev,
      step: prev.step === 3 ? 2 : 1,
    }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setStepError(null);

    const parsedName = characterNameSchema.safeParse(draft.name);
    if (!parsedName.success) {
      setDraft((prev) => ({ ...prev, step: 1 }));
      setNameError(parsedName.error.issues[0]?.message ?? "Please enter a valid name.");
      return;
    }
    if (!draft.partnerType) {
      setDraft((prev) => ({ ...prev, step: 2 }));
      setStepError("Select one partner type.");
      return;
    }
    if (!draft.personality) {
      setStepError("Select one personality archetype.");
      return;
    }
    if (draft.personality === "custom" && !draft.customPersonality.trim()) {
      setStepError("Describe your custom personality notes to continue.");
      return;
    }

    setCreating(true);
    try {
      const created = await createCharacter({
        name: parsedName.data,
        partnerType: draft.partnerType,
        personality: draft.personality,
        customPersonality:
          draft.personality === "custom" ? draft.customPersonality.trim() : undefined,
        avatarStyleId: draft.avatarStyleId,
        voicePreference: draft.voicePreference,
        language: draft.language,
        conversationStyle: draft.conversationStyle,
        responseLength: draft.responseLength,
        memoryEnabled: settings.memoryEnabledByDefault,
      });

      await clearWizardDraft();
      pushToast(`${created.name} is ready.`, "success");
      router.push(`/chat?character=${encodeURIComponent(created.id)}`);
    } catch (err) {
      setStepError(
        err instanceof Error ? err.message : "Could not create character."
      );
      setCreating(false);
    }
  };

  const selectedPersonalityMeta = draft.personality
    ? getPersonalityMeta(draft.personality)
    : null;
  const selectedPartnerMeta = draft.partnerType
    ? getPartnerTypeMeta(draft.partnerType)
    : null;

  if (isLoaded && !canCreateMore) {
    return (
      <main
        id="main-content"
        className="relative flex min-h-dvh items-center justify-center bg-page px-6 py-12"
      >
        <SketchBackdrop variant="page" />
        <div className="relative z-10 w-full max-w-md rounded-2xl border border-hairline bg-surface p-6 text-center">
          <h1 className="font-serif text-[28px] font-normal text-ink">
            Character limit reached
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-secondary">
            You currently have {count} / {MAX_CHARACTERS} characters saved locally. Delete one of your existing characters in the workspace to create a replacement.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/chat">
              <Button variant="primary">Open Workspace</Button>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main
      id="main-content"
      className="relative min-h-dvh bg-page px-4 py-8 sm:px-6 md:py-12"
    >
      <SketchBackdrop variant="page" />
      <div className="relative z-10 mx-auto w-full max-w-3xl">
        <div className="mb-6 flex items-center justify-between gap-4 sm:mb-8">
          <Link
            href={count > 0 ? "/chat" : "/"}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-hairline bg-surface px-4 text-[14px] font-medium text-ink shadow-(--shadow-subtle) transition-[background-color,transform] duration-150 hover:bg-raised active:scale-[0.98] sm:h-10"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            <span>{count > 0 ? "Back to Workspace" : "Back"}</span>
          </Link>
          <span className="rounded-lg border border-hairline bg-surface px-3 py-1.5 font-mono text-[12px] tabular-nums text-ink-secondary">
            {count} / {MAX_CHARACTERS} characters
          </span>
        </div>

        <StepIndicator currentStep={draft.step} />

        <form onSubmit={handleCreate} className="mt-8">
          <AnimatePresence mode="wait">
            {draft.step === 1 ? (
              <motion.section
                key="step-1"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-2xl border border-hairline bg-surface p-6 sm:p-8"
              >
                <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h1 className="font-serif text-[30px] font-normal leading-tight text-ink sm:text-[34px]">
                      What is your partner’s name?
                    </h1>
                    <p className="mt-2 text-[14px] text-ink-secondary">
                      Choose a name for your fictional AI companion. An initial monogram is generated automatically.
                    </p>
                  </div>
                  <CharacterAvatar
                    avatar={{
                      styleId: draft.avatarStyleId,
                      initials: previewInitials,
                    }}
                    name={trimmedName || "Partner"}
                    size="xl"
                  />
                </div>

                <div className="mt-6">
                  <label
                    htmlFor="character-name-input"
                    className="block text-[13px] font-medium text-ink-secondary"
                  >
                    Partner name
                  </label>
                  <div className="mt-2 flex items-center gap-3">
                    <input
                      id="character-name-input"
                      type="text"
                      value={draft.name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleContinue();
                        }
                      }}
                      maxLength={MAX_CHARACTER_NAME_LENGTH}
                      placeholder="e.g. Aria"
                      autoFocus
                      aria-invalid={Boolean(nameError)}
                      aria-describedby={nameError ? "character-name-error" : undefined}
                      className="h-11 w-full rounded-lg border border-hairline-strong bg-page px-3.5 text-[16px] text-ink placeholder:text-ink-muted focus:border-teal dark:focus:border-salmon focus:outline-none sm:text-[15px]"
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[12px]">
                    {nameError ? (
                      <p id="character-name-error" className="text-negative">
                        {nameError}
                      </p>
                    ) : (
                      <span className="text-ink-muted">
                        Stored locally in your browser
                      </span>
                    )}
                    <span className="font-mono tabular-nums text-ink-muted">
                      {trimmedName.length} / {MAX_CHARACTER_NAME_LENGTH}
                    </span>
                  </div>
                </div>

                <div className="mt-6 border-t border-hairline pt-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] text-ink-secondary">
                      Name suggestions
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setNameOffset(
                          (prev) => (prev + 6) % RANDOM_NAME_SUGGESTIONS.length
                        )
                      }
                      className="inline-flex items-center gap-1.5 text-[13px] font-medium text-teal hover:underline dark:text-salmon cursor-pointer"
                    >
                      <Shuffle className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>More ideas</span>
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {visibleSuggestions.map((suggestion) => {
                      const active =
                        trimmedName.toLowerCase() === suggestion.toLowerCase();
                      return (
                        <button
                          key={suggestion}
                          type="button"
                          onClick={() => handleNameChange(suggestion)}
                          className={`rounded-lg border px-3 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                            active
                              ? "border-teal bg-teal text-teal-fg dark:border-salmon dark:bg-salmon dark:text-salmon-fg"
                              : "border-hairline bg-page text-ink-secondary hover:bg-raised hover:text-ink"
                          }`}
                        >
                          {suggestion}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.section>
            ) : null}

            {draft.step === 2 ? (
              <motion.section
                key="step-2"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-2xl border border-hairline bg-surface p-6 sm:p-8"
              >
                <h1 className="font-serif text-[30px] font-normal leading-tight text-ink sm:text-[34px]">
                  What is your partner type?
                </h1>
                <p className="mt-2 text-[14px] text-ink-secondary">
                  Select one fictional relationship archetype for {trimmedName || "your character"}. All characters are adult, fictional, and built for respectful dialogue.
                </p>

                <div className="mt-6 space-y-6">
                  <div>
                    <h2 className="text-[14px] font-medium text-ink">
                      Realistic partners
                    </h2>
                    <div
                      role="radiogroup"
                      aria-label="Realistic partners"
                      className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                    >
                      {realisticTypes.map((item) => {
                        const selected = draft.partnerType === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => {
                              setStepError(null);
                              setDraft((prev) => ({
                                ...prev,
                                partnerType: item.id,
                              }));
                            }}
                            className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                              selected
                                ? "border-teal bg-raised dark:border-salmon"
                                : "border-hairline bg-page hover:bg-raised/60"
                            }`}
                          >
                            <div className="flex w-full items-center justify-between gap-2">
                              <span className="text-[14px] font-medium text-ink">
                                {item.label}
                              </span>
                              {selected ? (
                                <Check
                                  className="h-4 w-4 shrink-0 text-teal dark:text-salmon"
                                  strokeWidth={1.75}
                                />
                              ) : null}
                            </div>
                            <span className="mt-1 text-[13px] leading-snug text-ink-secondary">
                              {item.description}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="border-t border-hairline pt-6">
                    <h2 className="text-[14px] font-medium text-ink">
                      Fantasy partners
                    </h2>
                    <div
                      role="radiogroup"
                      aria-label="Fantasy partners"
                      className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                    >
                      {fantasyTypes.map((item) => {
                        const selected = draft.partnerType === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => {
                              setStepError(null);
                              setDraft((prev) => ({
                                ...prev,
                                partnerType: item.id,
                              }));
                            }}
                            className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                              selected
                                ? "border-teal bg-raised dark:border-salmon"
                                : "border-hairline bg-page hover:bg-raised/60"
                            }`}
                          >
                            <div className="flex w-full items-center justify-between gap-2">
                              <span className="text-[14px] font-medium text-ink">
                                {item.label}
                              </span>
                              {selected ? (
                                <Check
                                  className="h-4 w-4 shrink-0 text-teal dark:text-salmon"
                                  strokeWidth={1.75}
                                />
                              ) : null}
                            </div>
                            <span className="mt-1 text-[13px] leading-snug text-ink-secondary">
                              {item.description}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </motion.section>
            ) : null}

            {draft.step === 3 ? (
              <motion.section
                key="step-3"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-2xl border border-hairline bg-surface p-6 sm:p-8"
              >
                <h1 className="font-serif text-[30px] font-normal leading-tight text-ink sm:text-[34px]">
                  What is your partner’s behaviour?
                </h1>
                <p className="mt-2 text-[14px] text-ink-secondary">
                  Select one personality style for {trimmedName || "your character"}.
                </p>

                <div
                  role="radiogroup"
                  aria-label="Partner personality"
                  className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                >
                  {PERSONALITIES.map((item) => {
                    const selected = draft.personality === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          setStepError(null);
                          setDraft((prev) => ({
                            ...prev,
                            personality: item.id,
                          }));
                        }}
                        className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                          selected
                            ? "border-teal bg-raised dark:border-salmon"
                            : "border-hairline bg-page hover:bg-raised/60"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="text-[14px] font-medium text-ink">
                            {item.label}
                          </span>
                          {selected ? (
                            <Check
                              className="h-4 w-4 shrink-0 text-teal dark:text-salmon"
                              strokeWidth={1.75}
                            />
                          ) : null}
                        </div>
                        <span className="mt-1 text-[13px] leading-snug text-ink-secondary">
                          {item.description}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {draft.personality === "custom" ? (
                  <div className="mt-5">
                    <label
                      htmlFor="custom-personality-notes"
                      className="block text-[13px] font-medium text-ink-secondary"
                    >
                      Custom personality notes
                    </label>
                    <textarea
                      id="custom-personality-notes"
                      rows={3}
                      maxLength={MAX_CUSTOM_PERSONALITY_LENGTH}
                      value={draft.customPersonality}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          customPersonality: e.target.value,
                        }))
                      }
                      placeholder="Describe tone, quirks, and interests while keeping interactions respectful and fictional."
                      className="mt-2 w-full rounded-lg border border-hairline-strong bg-page p-3 text-[14px] text-ink placeholder:text-ink-muted focus:border-teal dark:focus:border-salmon focus:outline-none"
                    />
                    <div className="mt-1 text-right font-mono text-[12px] tabular-nums text-ink-muted">
                      {draft.customPersonality.length} / {MAX_CUSTOM_PERSONALITY_LENGTH}
                    </div>
                  </div>
                ) : null}

                {selectedPersonalityMeta ? (
                  <div className="mt-6 rounded-xl border border-hairline bg-page p-4">
                    <div className="flex items-center gap-3">
                      <CharacterAvatar
                        avatar={{
                          styleId: draft.avatarStyleId,
                          initials: previewInitials,
                        }}
                        name={trimmedName || "Partner"}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="text-[14px] font-medium text-ink">
                          {trimmedName} · {selectedPartnerMeta?.label ?? "Partner"} ·{" "}
                          {selectedPersonalityMeta.label}
                        </p>
                        <p className="text-[12px] text-ink-muted">
                          Personality preview
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 text-[14px] leading-relaxed text-ink-secondary">
                      “{selectedPersonalityMeta.previewSample}”
                    </p>
                  </div>
                ) : null}

                <div className="mt-6 border-t border-hairline pt-5">
                  <button
                    type="button"
                    aria-expanded={showAdvanced}
                    onClick={() => setShowAdvanced((v) => !v)}
                    className="flex w-full items-center justify-between text-[14px] font-medium text-ink-secondary hover:text-ink cursor-pointer"
                  >
                    <span>Optional advanced customization</span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-150 ${
                        showAdvanced ? "rotate-180" : ""
                      }`}
                      strokeWidth={1.5}
                    />
                  </button>

                  {showAdvanced ? (
                    <div className="mt-5 space-y-5">
                      <div>
                        <span className="block text-[13px] font-medium text-ink-secondary">
                          Character avatar palette
                        </span>
                        <div className="mt-2.5 flex flex-wrap gap-2.5">
                          {(Object.keys(AVATAR_STYLES) as AvatarStyleId[]).map(
                            (styleId) => {
                              const active = draft.avatarStyleId === styleId;
                              return (
                                <button
                                  key={styleId}
                                  type="button"
                                  onClick={() => {
                                    setAvatarOverridden(true);
                                    setDraft((prev) => ({
                                      ...prev,
                                      avatarStyleId: styleId,
                                    }));
                                  }}
                                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[13px] cursor-pointer ${
                                    active
                                      ? "border-teal bg-raised text-ink dark:border-salmon"
                                      : "border-hairline bg-page text-ink-secondary hover:bg-raised/60"
                                  }`}
                                >
                                  <CharacterAvatar
                                    avatar={{ styleId, initials: previewInitials }}
                                    name={trimmedName || "Preview"}
                                    size="sm"
                                  />
                                  <span>{AVATAR_STYLES[styleId].label}</span>
                                </button>
                              );
                            }
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="wizard-language"
                            className="block text-[13px] font-medium text-ink-secondary"
                          >
                            Preferred language
                          </label>
                          <select
                            id="wizard-language"
                            value={draft.language}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                language: e.target.value,
                              }))
                            }
                            className="mt-1.5 h-10 w-full rounded-lg border border-hairline-strong bg-page px-3 text-[14px] text-ink focus:border-teal dark:focus:border-salmon focus:outline-none"
                          >
                            {SUPPORTED_LANGUAGES.map((lang) => (
                              <option key={lang.code} value={lang.code}>
                                {lang.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="wizard-voice"
                            className="block text-[13px] font-medium text-ink-secondary"
                          >
                            Female voice selection
                          </label>
                          <div className="mt-1.5 flex gap-2">
                            <select
                              id="wizard-voice"
                              value={draft.voicePreference}
                              onChange={(e) =>
                                setDraft((prev) => ({
                                  ...prev,
                                  voicePreference: e.target.value as VoicePresetId,
                                }))
                              }
                              className="h-10 w-full rounded-lg border border-hairline-strong bg-page px-3 text-[14px] text-ink focus:border-teal dark:focus:border-salmon focus:outline-none"
                            >
                              {VOICE_PRESETS.map((v) => (
                                <option key={v.id} value={v.id}>
                                  {v.label} — {v.description}
                                </option>
                              ))}
                            </select>
                            <Button
                              variant="secondary"
                              size="icon"
                              aria-label="Preview selected voice"
                              onClick={() =>
                                speakText({
                                  text:
                                    selectedPersonalityMeta?.previewSample ??
                                    `Hello, I am ${trimmedName || "your character"}.`,
                                  voicePreset: draft.voicePreference,
                                  language: draft.language,
                                  volume: settings.volume,
                                  speed: settings.speechSpeed,
                                })
                              }
                              className="h-10 w-10 shrink-0"
                            >
                              <Volume2 className="h-4 w-4" strokeWidth={1.5} />
                            </Button>
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="wizard-style"
                            className="block text-[13px] font-medium text-ink-secondary"
                          >
                            Conversation style
                          </label>
                          <select
                            id="wizard-style"
                            value={draft.conversationStyle}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                conversationStyle: e.target
                                  .value as ConversationStyle,
                              }))
                            }
                            className="mt-1.5 h-10 w-full rounded-lg border border-hairline-strong bg-page px-3 text-[14px] text-ink focus:border-teal dark:focus:border-salmon focus:outline-none"
                          >
                            {CONVERSATION_STYLES.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.label} — {s.description}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="wizard-length"
                            className="block text-[13px] font-medium text-ink-secondary"
                          >
                            Response length
                          </label>
                          <select
                            id="wizard-length"
                            value={draft.responseLength}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                responseLength: e.target.value as ResponseLength,
                              }))
                            }
                            className="mt-1.5 h-10 w-full rounded-lg border border-hairline-strong bg-page px-3 text-[14px] text-ink focus:border-teal dark:focus:border-salmon focus:outline-none"
                          >
                            {(
                              Object.keys(
                                RESPONSE_LENGTH_CONFIG
                              ) as ResponseLength[]
                            ).map((key) => (
                              <option key={key} value={key}>
                                {RESPONSE_LENGTH_CONFIG[key].label} —{" "}
                                {RESPONSE_LENGTH_CONFIG[key].description}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              </motion.section>
            ) : null}
          </AnimatePresence>

          {stepError ? (
            <p role="alert" className="mt-4 text-[13px] text-negative">
              {stepError}
            </p>
          ) : null}

          <div className="sticky bottom-0 z-20 -mx-4 mt-6 flex items-center justify-between gap-3 border-t border-hairline bg-page/95 px-4 pt-3 pb-safe backdrop-blur-sm sm:static sm:mx-0 sm:border-t-0 sm:bg-transparent sm:px-0 sm:py-0 sm:backdrop-blur-none">
            {draft.step > 1 ? (
              <Button
                variant="secondary"
                size="lg"
                onClick={handleBack}
                className="h-12 flex-1 rounded-xl sm:flex-none sm:min-w-32"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
                <span>Back</span>
              </Button>
            ) : (
              <div className="hidden sm:block" />
            )}

            {draft.step < 3 ? (
              <Button
                variant="primary"
                size="lg"
                onClick={handleContinue}
                className="h-12 flex-1 rounded-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] dark:bg-salmon dark:text-salmon-fg dark:hover:bg-salmon-hover sm:flex-none sm:min-w-40"
              >
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Button>
            ) : (
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={creating}
                className="h-12 flex-1 rounded-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] dark:bg-salmon dark:text-salmon-fg dark:hover:bg-salmon-hover sm:flex-none sm:min-w-44"
              >
                <span>{creating ? "Creating" : "Create Character"}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Button>
            )}
          </div>
        </form>
      </div>
    </main>
  );
}
