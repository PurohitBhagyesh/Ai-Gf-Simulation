"use client";

import * as React from "react";
import { useThemeSettings } from "@/components/layout/ThemeProvider";
import type { LiveVoiceStatus } from "@/lib/audio/gemini-live-client";

interface AudioWaveformProps {
  status: LiveVoiceStatus;
  analyser: AnalyserNode | null;
}

const BAR_COUNT = 28;
const STATIC_LEVELS = Array.from({ length: BAR_COUNT }, () => 0.12);

export function AudioWaveform({ status, analyser }: AudioWaveformProps) {
  const { settings } = useThemeSettings();
  const [animatedLevels, setAnimatedLevels] = React.useState<number[]>(STATIC_LEVELS);

  const reduced = settings.reducedMotion || !settings.animationsEnabled;
  const isIdle =
    reduced || status === "ended" || status === "error" || status === "muted";

  React.useEffect(() => {
    if (isIdle) return;

    let rafId = 0;
    const freqBuffer = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;
    let phase = 0;

    const tick = () => {
      phase += status === "speaking" ? 0.14 : status === "thinking" ? 0.08 : 0.05;

      if (analyser && freqBuffer && status === "listening") {
        analyser.getByteFrequencyData(freqBuffer);
        const step = Math.max(1, Math.floor(freqBuffer.length / BAR_COUNT));
        const next: number[] = [];
        for (let i = 0; i < BAR_COUNT; i += 1) {
          const sample = freqBuffer[Math.min(freqBuffer.length - 1, i * step)] ?? 0;
          next.push(Math.max(0.12, Math.min(1, sample / 210)));
        }
        setAnimatedLevels(next);
      } else {
        const baseAmp =
          status === "speaking" ? 0.55 : status === "thinking" ? 0.3 : 0.2;
        const next = Array.from({ length: BAR_COUNT }, (_, idx) => {
          const wave = Math.sin(phase + idx * 0.42) * 0.5 + 0.5;
          return Math.max(0.12, Math.min(0.95, 0.14 + wave * baseAmp));
        });
        setAnimatedLevels(next);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [analyser, status, isIdle]);

  const levels = isIdle ? STATIC_LEVELS : animatedLevels;

  return (
    <div
      aria-hidden="true"
      className="flex h-16 w-full max-w-sm items-center justify-center gap-1"
    >
      {levels.map((level, idx) => (
        <span
          key={idx}
          className={`w-1 rounded-full transition-transform duration-75 ${
            status === "speaking"
              ? "bg-salmon"
              : "bg-teal dark:bg-salmon/80"
          }`}
          style={{
            height: "48px",
            transform: `scaleY(${level})`,
          }}
        />
      ))}
    </div>
  );
}
