import { SUPPORTED_LANGUAGES, VOICE_PRESETS } from "@/config/constants";
import type { VoicePresetId } from "@/types/domain";

export interface ResolvedBrowserVoice {
  presetId: VoicePresetId;
  label: string;
  browserVoice: SpeechSynthesisVoice | null;
  browserVoiceName: string | null;
  pitch: number;
  rateOffset: number;
  geminiVoiceName: string;
}

export function getBcp47ForLanguage(languageName: string): string {
  const found = SUPPORTED_LANGUAGES.find(
    (l) => l.code.toLowerCase() === languageName.toLowerCase()
  );
  return found?.bcp47 ?? "en-US";
}

export function getAvailableBrowserVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return [];
  }
  return window.speechSynthesis.getVoices();
}

export function resolveVoiceForBrowser(
  presetId: VoicePresetId,
  languageName: string
): ResolvedBrowserVoice {
  const preset = VOICE_PRESETS.find((p) => p.id === presetId) ?? VOICE_PRESETS[4];
  const voices = getAvailableBrowserVoices();
  const bcp47 = getBcp47ForLanguage(languageName);
  const langPrefix = bcp47.split("-")[0]?.toLowerCase() ?? "en";

  const langMatched = voices.filter((v) =>
    v.lang.toLowerCase().startsWith(langPrefix)
  );
  const pool = langMatched.length > 0 ? langMatched : voices;

  let chosen: SpeechSynthesisVoice | null = null;
  for (const hint of preset.preferredBrowserVoiceHints) {
    const found = pool.find((v) => v.name.toLowerCase().includes(hint));
    if (found) {
      chosen = found;
      break;
    }
  }

  if (!chosen && pool.length > 0) {
    // Prefer female-sounding or natural local voices if available
    chosen =
      pool.find((v) => /female|woman|samantha|victoria|karen|ava|emma|aria/i.test(v.name)) ??
      pool[0] ??
      null;
  }

  return {
    presetId: preset.id,
    label: preset.label,
    browserVoice: chosen,
    browserVoiceName: chosen ? `${chosen.name} (${chosen.lang})` : null,
    pitch: preset.speechPitch,
    rateOffset: preset.speechRateOffset,
    geminiVoiceName: preset.geminiVoiceName,
  };
}
