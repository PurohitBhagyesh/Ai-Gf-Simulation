import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { SketchBackdrop } from "@/components/ui/SketchBackdrop";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "How AI GF Simulation stores data locally in IndexedDB, transmits context to Google Gemini, and handles rate-limiting cookies.",
};

export default function PrivacyPage() {
  return (
    <main id="main-content" className="relative min-h-dvh bg-page px-4 py-8 sm:px-6 md:py-12">
      <SketchBackdrop variant="page" />
      <div className="relative z-10 mx-auto max-w-3xl space-y-8">
        <Link
          href="/chat"
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-hairline bg-surface px-4 text-[14px] font-medium text-ink shadow-(--shadow-subtle) transition-[background-color,transform] duration-150 hover:bg-raised active:scale-[0.98] sm:h-10"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          <span>Back to Workspace</span>
        </Link>

        <header>
          <h1 className="font-serif text-[32px] font-normal leading-tight text-ink sm:text-[38px]">
            Privacy & Data Architecture
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-secondary">
            No account or registration is required. Here is exactly where your data lives and when network requests occur.
          </p>
        </header>

        <section className="space-y-4 rounded-2xl border border-hairline bg-surface p-6 text-[14px] leading-relaxed text-ink-secondary">
          <h2 className="font-serif text-[22px] font-normal text-ink">
            1. Local browser storage (IndexedDB)
          </h2>
          <p>
            Your character profiles, conversation histories, character memories, settings, and onboarding drafts are stored locally inside your browser using IndexedDB (via Dexie.js). There is no central user database holding your private chat logs.
          </p>
          <p>
            Because data stays in your browser, clearing browser storage or switching devices will remove or omit saved conversations unless you export a JSON backup first.
          </p>
        </section>

        <section className="space-y-4 rounded-2xl border border-hairline bg-surface p-6 text-[14px] leading-relaxed text-ink-secondary">
          <h2 className="font-serif text-[22px] font-normal text-ink">
            2. Google Gemini transmission
          </h2>
          <p>
            AI GF Simulation is not offline-only or end-to-end encrypted. Whenever you send a message or start a voice session, the character configuration, approved memories, rolling summary, recent conversation turns within the context budget, and your prompt are transmitted to Google Gemini through our server-side API (or a short-lived ephemeral Live token) to generate responses.
          </p>
          <p>
            Avoid sharing sensitive personal information (passwords, financial numbers, government IDs, street addresses, or private contact details). Automated memory extraction filters common sensitive patterns so they are not saved to local memory.
          </p>
        </section>

        <section className="space-y-4 rounded-2xl border border-hairline bg-surface p-6 text-[14px] leading-relaxed text-ink-secondary">
          <h2 className="font-serif text-[22px] font-normal text-ink">
            3. Voice & microphone audio
          </h2>
          <p>
            Microphone audio is used only while you actively use dictation or Voice Mode. Raw microphone recordings are not saved to local storage or retained by our server.
          </p>
        </section>

        <section className="space-y-4 rounded-2xl border border-hairline bg-surface p-6 text-[14px] leading-relaxed text-ink-secondary">
          <h2 className="font-serif text-[22px] font-normal text-ink">
            4. Anonymous rate-limit cookies
          </h2>
          <p>
            To protect API quotas without requiring login, the server sets a signed, HTTP-only anonymous session cookie alongside IP-based daily counters. Anonymous rate limiting is best-effort and cannot uniquely identify every individual without accounts.
          </p>
        </section>
      </div>
    </main>
  );
}
