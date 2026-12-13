"use client";

import * as React from "react";
import { DEFAULT_DAILY_MESSAGE_LIMIT, DEFAULT_DAILY_VOICE_MINUTES } from "@/config/constants";
import type { UsageQuotaInfo } from "@/types/domain";

const DEFAULT_QUOTA: UsageQuotaInfo = {
  limit: DEFAULT_DAILY_MESSAGE_LIMIT,
  used: 0,
  remaining: DEFAULT_DAILY_MESSAGE_LIMIT,
  resetAt: 0,
  voiceLimitSeconds: DEFAULT_DAILY_VOICE_MINUTES * 60,
  voiceUsedSeconds: 0,
  voiceRemainingSeconds: DEFAULT_DAILY_VOICE_MINUTES * 60,
  storageMode: "memory",
};

export function formatResetCountdown(resetAt: number, nowMs: number): string {
  if (!resetAt || !nowMs) return "--h --m";
  const diffMs = Math.max(0, resetAt - nowMs);
  const totalMinutes = Math.floor(diffMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes.toString().padStart(2, "0")}m`;
}

export function useUsage() {
  const [quota, setQuota] = React.useState<UsageQuotaInfo>(DEFAULT_QUOTA);
  const [nowMs, setNowMs] = React.useState<number>(0);
  const [loading, setLoading] = React.useState(true);

  const refresh = React.useCallback(async () => {
    try {
      const res = await fetch("/api/usage", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as UsageQuotaInfo;
      setQuota(data);
      setNowMs(Date.now());
    } catch {
      // Offline or transient network issue; keep last known quota
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    const initTimer = window.setTimeout(() => {
      if (active) setNowMs(Date.now());
    }, 0);
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30_000);

    fetch("/api/usage", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<UsageQuotaInfo>) : null))
      .then((data) => {
        if (active && data) {
          setQuota(data);
          setNowMs(Date.now());
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      window.clearTimeout(initTimer);
      window.clearInterval(timer);
    };
  }, []);

  const resetCountdown = formatResetCountdown(quota.resetAt, nowMs);

  return {
    quota,
    setQuota,
    nowMs,
    resetCountdown,
    loading,
    refresh,
  };
}
