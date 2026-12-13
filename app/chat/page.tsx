import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatWorkspace } from "@/components/chat/ChatWorkspace";

export const metadata: Metadata = {
  title: "Workspace",
  description:
    "Chat and talk with your customized fictional AI companions powered by Google Gemini.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-dvh items-center justify-center bg-page text-[14px] text-ink-muted">
          Loading workspace
        </div>
      }
    >
      <ChatWorkspace />
    </Suspense>
  );
}
