"use client";

import { MotionConfig } from "motion/react";
import * as React from "react";
import { DEFAULT_APP_SETTINGS } from "@/config/constants";
import { getAppSettings, saveAppSettings } from "@/lib/database/repository";
import type { AppSettings, ThemePreference } from "@/types/domain";

interface ThemeContextValue {
  settings: AppSettings;
  resolvedTheme: "light" | "dark";
  loading: boolean;
  updateSettings: (
    updates: Partial<Omit<AppSettings, "id">>
  ) => Promise<AppSettings>;
  cycleTheme: () => Promise<void>;
}

const ThemeContext = React.createContext<ThemeContextValue | null>(null);

function resolveSystemTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function applyDocumentTheme(
  themePref: ThemePreference,
  reducedMotion: boolean,
  animationsEnabled: boolean
): "light" | "dark" {
  const resolved = themePref === "system" ? resolveSystemTheme() : themePref;
  if (typeof document !== "undefined") {
    document.documentElement.setAttribute("data-theme", resolved);
    document.documentElement.setAttribute(
      "data-reduced-motion",
      reducedMotion || !animationsEnabled ? "true" : "false"
    );
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem("aigf-theme", themePref);
      window.localStorage.setItem(
        "aigf-reduced-motion",
        reducedMotion || !animationsEnabled ? "true" : "false"
      );
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }
  return resolved;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = React.useState<AppSettings>({
    ...DEFAULT_APP_SETTINGS,
  });
  const [resolvedTheme, setResolvedTheme] = React.useState<"light" | "dark">("light");
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    getAppSettings()
      .then((loaded) => {
        if (!active) return;
        setSettings(loaded);
        const resolved = applyDocumentTheme(
          loaded.theme,
          loaded.reducedMotion,
          loaded.animationsEnabled
        );
        setResolvedTheme(resolved);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (settings.theme === "system") {
        setResolvedTheme(
          applyDocumentTheme(
            "system",
            settings.reducedMotion,
            settings.animationsEnabled
          )
        );
      }
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [settings.theme, settings.reducedMotion, settings.animationsEnabled]);

  const updateSettings = React.useCallback(
    async (updates: Partial<Omit<AppSettings, "id">>) => {
      const next = await saveAppSettings(updates);
      setSettings(next);
      setResolvedTheme(
        applyDocumentTheme(
          next.theme,
          next.reducedMotion,
          next.animationsEnabled
        )
      );
      return next;
    },
    []
  );

  const cycleTheme = React.useCallback(async () => {
    const order: ThemePreference[] = ["light", "dark", "system"];
    const idx = order.indexOf(settings.theme);
    const nextTheme = order[(idx + 1) % order.length] ?? "light";
    await updateSettings({ theme: nextTheme });
  }, [settings.theme, updateSettings]);

  const motionPolicy =
    settings.reducedMotion || !settings.animationsEnabled ? "always" : "user";

  return (
    <ThemeContext.Provider
      value={{ settings, resolvedTheme, loading, updateSettings, cycleTheme }}
    >
      <MotionConfig reducedMotion={motionPolicy}>{children}</MotionConfig>
    </ThemeContext.Provider>
  );
}

export function useThemeSettings() {
  const ctx = React.useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useThemeSettings must be used inside ThemeProvider");
  }
  return ctx;
}
