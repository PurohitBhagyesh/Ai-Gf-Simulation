import { getBcp47ForLanguage, resolveVoiceForBrowser } from "@/lib/audio/voices";
import type { VoicePresetId } from "@/types/domain";

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: { transcript: string };
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: Event & { error?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function stopSpeaking(): void {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function speakText(params: {
  text: string;
  voicePreset: VoicePresetId;
  language: string;
  volume: number;
  speed: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}): boolean {
  if (!isSpeechSynthesisSupported()) {
    params.onError?.();
    return false;
  }

  const plainText = params.text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[`*_~#>]/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .trim();

  if (!plainText) {
    params.onEnd?.();
    return false;
  }

  window.speechSynthesis.cancel();
  const resolved = resolveVoiceForBrowser(params.voicePreset, params.language);
  const utterance = new SpeechSynthesisUtterance(plainText);
  utterance.lang = getBcp47ForLanguage(params.language);
  if (resolved.browserVoice) {
    utterance.voice = resolved.browserVoice;
  }
  utterance.volume = Math.max(0, Math.min(1, params.volume));
  utterance.rate = Math.max(0.65, Math.min(1.65, params.speed + resolved.rateOffset));
  utterance.pitch = resolved.pitch;

  utterance.onstart = () => params.onStart?.();
  utterance.onend = () => params.onEnd?.();
  utterance.onerror = () => params.onError?.();

  window.speechSynthesis.speak(utterance);
  return true;
}

export function startDictation(params: {
  language: string;
  continuous?: boolean;
  onInterim?: (text: string) => void;
  onFinal: (text: string) => void;
  onError?: (reason: string) => void;
  onEnd?: () => void;
}): (() => void) | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    params.onError?.("Speech recognition is not supported in this browser.");
    return null;
  }

  const recognition = new Ctor();
  recognition.continuous = params.continuous ?? false;
  recognition.interimResults = true;
  recognition.lang = getBcp47ForLanguage(params.language);

  recognition.onresult = (event) => {
    let interim = "";
    let finalChunk = "";
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const result = event.results[i];
      if (!result) continue;
      const transcript = result[0]?.transcript ?? "";
      if (result.isFinal) {
        finalChunk += transcript;
      } else {
        interim += transcript;
      }
    }
    if (interim.trim()) {
      params.onInterim?.(interim.trim());
    }
    if (finalChunk.trim()) {
      params.onFinal(finalChunk.trim());
    }
  };

  recognition.onerror = (event) => {
    const errCode = event.error ?? "unknown";
    if (errCode === "not-allowed" || errCode === "service-not-allowed") {
      params.onError?.("Microphone permission was denied.");
    } else if (errCode === "no-speech") {
      params.onError?.("No speech detected.");
    } else if (errCode !== "aborted") {
      params.onError?.(`Microphone input error (${errCode}).`);
    }
  };

  recognition.onend = () => {
    params.onEnd?.();
  };

  try {
    recognition.start();
  } catch {
    params.onError?.("Could not start microphone recognition.");
    return null;
  }

  return () => {
    try {
      recognition.stop();
    } catch {
      recognition.abort();
    }
  };
}
