import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { SketchBackdrop } from "@/components/ui/SketchBackdrop";

export const metadata: Metadata = {
  title: "How to Use",
  description:
    "Step-by-step guide to creating characters, managing conversation memory, using voice mode, and exporting local data in AI GF Simulation.",
};

const GUIDE_STEPS: Array<{ title: string; body: string }> = [
  {
    title: "1. Enter the application",
    body: "From the entrance screen, select Enter. If you already have saved characters in this browser, you open straight into the chat workspace; otherwise, the three-step character wizard opens.",
  },
  {
    title: "2. Create a character",
    body: "Enter a partner name (or pick a suggestion) to generate a custom initial monogram. You can save up to three independent characters at once.",
  },
  {
    title: "3. Select partner type and personality",
    body: "Choose one archetype from Realistic or Fantasy partners, then select a personality profile or write your own Custom notes with respectful boundaries. Open Optional advanced customization to set language, voice preset, conversation style, and reply length.",
  },
  {
    title: "4. Start a text conversation",
    body: "Type in the bottom composer or pick a suggested conversation starter. Press Enter to send and Shift + Enter for a new line. You can edit your messages, copy replies, stop generation mid-stream, search history, or regenerate a reply.",
  },
  {
    title: "5. Start a voice conversation",
    body: "Select Voice in the conversation header to enter fullscreen Voice Mode. When Gemini Live credentials are configured on the server, audio streams in real time; otherwise, the app automatically falls back to browser speech recognition and speech synthesis.",
  },
  {
    title: "6. Manage characters",
    body: "Switch between your saved characters from the left sidebar (or slide-out drawer on mobile). Use the character options menu to edit details, rename, change avatar palettes, or delete a character to free a slot.",
  },
  {
    title: "7. Adjust settings",
    body: "Open Settings from the sidebar to switch between Light, Dark, and System themes, control reduced motion, tune voice volume and speed, and set default language or reply length.",
  },
  {
    title: "8. Manage memories",
    body: "Each character keeps an isolated memory store and rolling conversation summary. Open Memory manager in the character options menu to inspect, add, edit, delete, or pause remembered details.",
  },
  {
    title: "9. Understand daily limits",
    body: "To protect API usage, the server enforces a daily allowance of 20 AI text requests (including regenerations) and 15 minutes of voice sessions across all characters, resetting automatically at midnight UTC.",
  },
  {
    title: "10. Export or delete local data",
    body: "Export individual chats as Markdown or JSON from the character menu, or export and restore a full IndexedDB backup from Settings. Clearing browser site data permanently erases local conversations.",
  },
];

export default function GuidePage() {
  return (
    <main id="main-content" className="relative min-h-dvh bg-page px-4 py-8 sm:px-6 md:py-12">
      <SketchBackdrop variant="page" />
      <div className="relative z-10 mx-auto max-w-3xl space-y-8">
        <div className="flex items-center justify-between">
          <Link
            href="/chat"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-hairline bg-surface px-4 text-[14px] font-medium text-ink shadow-(--shadow-subtle) transition-[background-color,transform] duration-150 hover:bg-raised active:scale-[0.98] sm:h-10"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            <span>Back to Workspace</span>
          </Link>
        </div>

        <header>
          <h1 className="font-serif text-[32px] font-normal leading-tight text-ink sm:text-[38px]">
            How to Use AI GF Simulation
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-secondary">
            A concise guide to building characters, conversing by text or voice, and managing your local data.
          </p>
        </header>

        <div className="rounded-2xl border border-hairline bg-surface p-5">
          <p className="text-[14px] font-medium text-ink">
            Fictional AI Simulation Disclosure
          </p>
          <p className="mt-1.5 text-[14px] leading-relaxed text-ink-secondary">
            AI GF Simulation provides fictional, AI-generated character interactions powered by Google Gemini. Characters are not real people and are designed for creative entertainment and respectful dialogue, not as replacements for real human relationships.
          </p>
        </div>

        <ol className="space-y-4">
          {GUIDE_STEPS.map((step) => (
            <li
              key={step.title}
              className="rounded-2xl border border-hairline bg-surface p-5"
            >
              <h2 className="text-[16px] font-medium text-ink">{step.title}</h2>
              <p className="mt-1.5 text-[14px] leading-relaxed text-ink-secondary">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}
