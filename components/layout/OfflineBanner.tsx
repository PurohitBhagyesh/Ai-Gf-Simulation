"use client";

import { WifiOff } from "lucide-react";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

export function OfflineBanner() {
  const online = useOnlineStatus();
  if (online) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 border-b border-hairline bg-raised px-4 py-2 text-[13px] text-ink-secondary"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-negative" strokeWidth={1.5} />
      <span>
        You are offline. Saved conversations remain readable, while new AI replies and cloud voice require an internet connection.
      </span>
    </div>
  );
}
