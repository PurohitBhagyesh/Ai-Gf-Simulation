"use client";

import {
  ArrowLeft,
  Download,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useThemeSettings } from "@/components/layout/ThemeProvider";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { SketchBackdrop } from "@/components/ui/SketchBackdrop";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";
import {
  RESPONSE_LENGTH_CONFIG,
  SUPPORTED_LANGUAGES,
  VOICE_PRESETS,
} from "@/config/constants";
import { useUsage } from "@/hooks/useUsage";
import { resolveVoiceForBrowser } from "@/lib/audio/voices";
import {
  clearAllConversations,
  deleteAllCharactersAndData,
  exportAllData,
  getStorageSummary,
  importAllData,
  resetEntireApplication,
} from "@/lib/database/repository";
import type {
  ResponseLength,
  ThemePreference,
  VoicePresetId,
} from "@/types/domain";

function formatBytes(bytes?: number): string {
  if (bytes === undefined) return "Unavailable in this browser";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function SettingsView() {
  const router = useRouter();
  const { settings, updateSettings } = useThemeSettings();
  const { quota, resetCountdown } = useUsage();
  const { pushToast } = useToast();

  const [storageInfo, setStorageInfo] = React.useState<{
    characterCount: number;
    messageCount: number;
    memoryCount: number;
    usageBytes?: number;
    quotaBytes?: number;
  } | null>(null);
  const [browserVoiceName, setBrowserVoiceName] = React.useState<string | null>(
    null
  );
  const [confirmAction, setConfirmAction] = React.useState<
    "clear-chats" | "delete-chars" | "reset-app" | null
  >(null);

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const loadSummary = React.useCallback(async () => {
    const info = await getStorageSummary();
    setStorageInfo(info);
  }, []);

  React.useEffect(() => {
    let active = true;
    getStorageSummary().then((info) => {
      if (active) setStorageInfo(info);
    });
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    const updateVoiceLabel = () => {
      const resolved = resolveVoiceForBrowser(
        settings.defaultVoice,
        settings.defaultLanguage
      );
      setBrowserVoiceName(resolved.browserVoiceName);
    };
    updateVoiceLabel();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.addEventListener("voiceschanged", updateVoiceLabel);
      return () =>
        window.speechSynthesis.removeEventListener(
          "voiceschanged",
          updateVoiceLabel
        );
    }
  }, [settings.defaultVoice, settings.defaultLanguage]);

  const handleExportAll = async () => {
    const bundle = await exportAllData();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ai-gf-simulation-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    pushToast("Exported all local data.", "success");
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      pushToast("Backup file exceeds the 5 MB limit.", "error");
      return;
    }

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const result = await importAllData(parsed);
      await loadSummary();
      pushToast(
        `Imported ${result.charactersImported} characters and ${result.messagesImported} messages.`,
        "success"
      );
    } catch {
      pushToast(
        "Import failed. Verify the file is a valid AI GF Simulation JSON export.",
        "error"
      );
    }
  };

  const runDestructiveAction = async () => {
    if (confirmAction === "clear-chats") {
      await clearAllConversations();
      pushToast("Cleared all saved conversations.", "neutral");
    } else if (confirmAction === "delete-chars") {
      await deleteAllCharactersAndData();
      pushToast("Deleted all characters and conversations.", "neutral");
    } else if (confirmAction === "reset-app") {
      await resetEntireApplication();
      try {
        localStorage.removeItem("aigf-theme");
        localStorage.removeItem("aigf-reduced-motion");
      } catch {
        // Ignore
      }
      pushToast("Application reset to initial state.", "neutral");
      setConfirmAction(null);
      router.push("/");
      return;
    }
    setConfirmAction(null);
    await loadSummary();
  };

  const themeOptions: Array<{
    id: ThemePreference;
    label: string;
    Icon: typeof Sun;
  }> = [
    { id: "light", label: "Light", Icon: Sun },
    { id: "dark", label: "Dark", Icon: Moon },
    { id: "system", label: "System", Icon: Monitor },
  ];

  return (
    <main id="main-content" className="relative min-h-dvh bg-page px-4 py-8 sm:px-6 md:py-12">
      <SketchBackdrop variant="page" />
      <div className="relative z-10 mx-auto max-w-3xl space-y-8">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/chat"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-hairline bg-surface px-4 text-[14px] font-medium text-ink shadow-(--shadow-subtle) transition-[background-color,transform] duration-150 hover:bg-raised active:scale-[0.98] sm:h-10"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            <span>Back to Workspace</span>
          </Link>
        </div>

        <header>
          <h1 className="font-serif text-[32px] font-normal leading-tight text-ink sm:text-[36px]">
            Settings
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-secondary">
            Manage appearance, voice defaults, conversation preferences, daily usage, and local IndexedDB data.
          </p>
        </header>

        {/* Appearance */}
        <section className="rounded-2xl border border-hairline bg-surface p-6">
          <h2 className="font-serif text-[22px] font-normal text-ink">
            Appearance
          </h2>
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {themeOptions.map(({ id, label, Icon }) => {
              const active = settings.theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => void updateSettings({ theme: id })}
                  aria-pressed={active}
                  className={`flex h-11 items-center justify-center gap-2 rounded-xl border text-[14px] font-medium transition-colors cursor-pointer ${
                    active
                      ? "border-teal bg-raised text-ink dark:border-salmon"
                      : "border-hairline bg-page text-ink-secondary hover:bg-raised/60"
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.5} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 divide-y divide-hairline">
            <Switch
              checked={settings.animationsEnabled}
              onCheckedChange={(checked) =>
                void updateSettings({ animationsEnabled: checked })
              }
              label="Interface animations"
              description="Smooth page transitions, message reveals, and waveform motion."
            />
            <Switch
              checked={settings.reducedMotion}
              onCheckedChange={(checked) =>
                void updateSettings({ reducedMotion: checked })
              }
              label="Force reduced motion"
              description="Overrides motion effects across the app regardless of OS settings."
            />
          </div>
        </section>

        {/* Audio */}
        <section className="rounded-2xl border border-hairline bg-surface p-6">
          <h2 className="font-serif text-[22px] font-normal text-ink">Audio</h2>
          <div className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="settings-default-voice"
                className="block text-[13px] font-medium text-ink-secondary"
              >
                Default female voice preset
              </label>
              <select
                id="settings-default-voice"
                value={settings.defaultVoice}
                onChange={(e) =>
                  void updateSettings({
                    defaultVoice: e.target.value as VoicePresetId,
                  })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-hairline-strong bg-page px-3 text-[14px] text-ink focus:border-teal dark:focus:border-salmon focus:outline-none"
              >
                {VOICE_PRESETS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label} — {v.description}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-[12px] text-ink-muted">
                Matched browser fallback voice:{" "}
                <span className="text-ink-secondary">
                  {browserVoiceName ?? "Default system speech voice"}
                </span>
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block rounded-xl border border-hairline bg-page p-3.5">
                <div className="flex items-center justify-between text-[13px] text-ink-secondary">
                  <span>Playback volume</span>
                  <span className="font-mono tabular-nums text-ink">
                    {Math.round(settings.volume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.volume}
                  onChange={(e) =>
                    void updateSettings({
                      volume: Number.parseFloat(e.target.value),
                    })
                  }
                  className="mt-2.5 w-full accent-teal dark:accent-salmon"
                />
              </label>

              <label className="block rounded-xl border border-hairline bg-page p-3.5">
                <div className="flex items-center justify-between text-[13px] text-ink-secondary">
                  <span>Speech speed</span>
                  <span className="font-mono tabular-nums text-ink">
                    {settings.speechSpeed.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.4}
                  step={0.05}
                  value={settings.speechSpeed}
                  onChange={(e) =>
                    void updateSettings({
                      speechSpeed: Number.parseFloat(e.target.value),
                    })
                  }
                  className="mt-2.5 w-full accent-teal dark:accent-salmon"
                />
              </label>
            </div>

            <div className="divide-y divide-hairline">
              <Switch
                checked={settings.autoVoicePlayback}
                onCheckedChange={(checked) =>
                  void updateSettings({ autoVoicePlayback: checked })
                }
                label="Automatic voice playback"
                description="Read new assistant text replies aloud automatically."
              />
              <Switch
                checked={settings.micAutoSend}
                onCheckedChange={(checked) =>
                  void updateSettings({ micAutoSend: checked })
                }
                label="Auto-send microphone dictation"
                description="Send transcribed speech immediately instead of placing it in the composer."
              />
            </div>
          </div>
        </section>

        {/* Conversation */}
        <section className="rounded-2xl border border-hairline bg-surface p-6">
          <h2 className="font-serif text-[22px] font-normal text-ink">
            Conversation defaults
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="settings-language"
                className="block text-[13px] font-medium text-ink-secondary"
              >
                Default language
              </label>
              <select
                id="settings-language"
                value={settings.defaultLanguage}
                onChange={(e) =>
                  void updateSettings({ defaultLanguage: e.target.value })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-hairline-strong bg-page px-3 text-[14px] text-ink focus:border-teal dark:focus:border-salmon focus:outline-none"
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
                htmlFor="settings-length"
                className="block text-[13px] font-medium text-ink-secondary"
              >
                Default response length
              </label>
              <select
                id="settings-length"
                value={settings.defaultResponseLength}
                onChange={(e) =>
                  void updateSettings({
                    defaultResponseLength: e.target.value as ResponseLength,
                  })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-hairline-strong bg-page px-3 text-[14px] text-ink focus:border-teal dark:focus:border-salmon focus:outline-none"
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
          <div className="mt-4">
            <Switch
              checked={settings.memoryEnabledByDefault}
              onCheckedChange={(checked) =>
                void updateSettings({ memoryEnabledByDefault: checked })
              }
              label="Enable memory on new characters"
              description="Each character keeps an isolated local memory store that you can edit anytime."
            />
          </div>
        </section>

        {/* Usage */}
        <section className="rounded-2xl border border-hairline bg-surface p-6">
          <h2 className="font-serif text-[22px] font-normal text-ink">
            Daily usage & limits
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-hairline bg-page p-4">
              <p className="text-[12px] text-ink-muted">Remaining messages</p>
              <p className="mt-1 font-mono text-[24px] font-medium tabular-nums text-ink">
                {quota.remaining} / {quota.limit}
              </p>
            </div>
            <div className="rounded-xl border border-hairline bg-page p-4">
              <p className="text-[12px] text-ink-muted">Reset countdown</p>
              <p className="mt-1 font-mono text-[24px] font-medium tabular-nums text-ink">
                {resetCountdown}
              </p>
            </div>
            <div className="rounded-xl border border-hairline bg-page p-4">
              <p className="text-[12px] text-ink-muted">Voice allowance left</p>
              <p className="mt-1 font-mono text-[24px] font-medium tabular-nums text-ink">
                {Math.ceil(quota.voiceRemainingSeconds / 60)}m /{" "}
                {Math.round(quota.voiceLimitSeconds / 60)}m
              </p>
            </div>
          </div>
          <p className="mt-3 text-[12px] text-ink-muted">
            Rate-limit enforcement backend:{" "}
            <span className="font-mono text-ink-secondary">
              {quota.storageMode}
            </span>
            . Limits are enforced server-side on a best-effort basis using signed anonymous cookies and IP protection.
          </p>
        </section>

        {/* Privacy & Data */}
        <section className="rounded-2xl border border-hairline bg-surface p-6">
          <h2 className="font-serif text-[22px] font-normal text-ink">
            Privacy and local data
          </h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-ink-secondary">
            All characters, chat logs, and memories live inside your browser’s IndexedDB. Clearing browser site data removes them permanently. Relevant context is sent to Google Gemini when generating replies.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-hairline bg-page p-3">
              <p className="text-[12px] text-ink-muted">Characters</p>
              <p className="mt-1 font-mono text-[18px] tabular-nums text-ink">
                {storageInfo?.characterCount ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-hairline bg-page p-3">
              <p className="text-[12px] text-ink-muted">Messages</p>
              <p className="mt-1 font-mono text-[18px] tabular-nums text-ink">
                {storageInfo?.messageCount ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-hairline bg-page p-3">
              <p className="text-[12px] text-ink-muted">Memories</p>
              <p className="mt-1 font-mono text-[18px] tabular-nums text-ink">
                {storageInfo?.memoryCount ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-hairline bg-page p-3">
              <p className="text-[12px] text-ink-muted">Browser usage</p>
              <p className="mt-1 font-mono text-[15px] tabular-nums text-ink">
                {formatBytes(storageInfo?.usageBytes)}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <Button variant="secondary" onClick={handleExportAll}>
              <Download className="h-4 w-4" strokeWidth={1.5} />
              <span>Export all data (JSON)</span>
            </Button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="sr-only"
              aria-label="Import JSON backup file"
            />
            <Button
              variant="secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-4 w-4" strokeWidth={1.5} />
              <span>Import data (JSON)</span>
            </Button>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5 border-t border-hairline pt-5">
            <Button
              variant="secondary"
              onClick={() => setConfirmAction("clear-chats")}
            >
              <Trash2 className="h-4 w-4 text-negative" strokeWidth={1.5} />
              <span>Clear all conversations</span>
            </Button>
            <Button
              variant="secondary"
              onClick={() => setConfirmAction("delete-chars")}
            >
              <Trash2 className="h-4 w-4 text-negative" strokeWidth={1.5} />
              <span>Delete all characters</span>
            </Button>
            <Button
              variant="danger"
              onClick={() => setConfirmAction("reset-app")}
            >
              <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
              <span>Reset application</span>
            </Button>
          </div>
        </section>
      </div>

      <Dialog
        open={confirmAction !== null}
        onClose={() => setConfirmAction(null)}
        title={
          confirmAction === "clear-chats"
            ? "Clear all conversations?"
            : confirmAction === "delete-chars"
              ? "Delete all characters?"
              : "Reset entire application?"
        }
        description="This permanently removes local data from your browser. Server-side daily request limits are unaffected."
      >
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmAction(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={runDestructiveAction}>
            Confirm
          </Button>
        </div>
      </Dialog>
    </main>
  );
}
