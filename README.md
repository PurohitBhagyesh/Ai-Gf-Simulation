# AI GF Simulation

**Your imagination. Your characters. Your conversations.**

AI GF Simulation is an interactive fictional AI character simulator powered by Google Gemini. It lets you design up to three distinct fictional companions, hold streaming text or real-time voice conversations, manage isolated per-character memories, and retain everything locally in your browser without creating an account.

---

## Features

- **Minimal Fullscreen Entrance** — Editorial serif presentation (`Make Your AI GF / and Have Fun.`) that routes returning visitors to the workspace or first-time visitors into character creation.
- **Three-Step Character Creation Wizard** — Validates names, generates custom initial-based avatars, offers 11 realistic and 16 fantasy partner archetypes, 17 personality styles (including Custom), and optional advanced customization for language, voice, conversation style, and reply length. Draft progress is preserved across steps.
- **Multi-Character Management (Up to 3)** — Independent IDs, avatars, chat histories, conversation memories, voice presets, and languages. Edit, rename, clear history, or delete and replace characters at any time.
- **Streaming Chat Workspace** — Real-time NDJSON streaming from Google Gemini with sanitized Markdown rendering, copy, inline edit & resend, regenerate, stop generation, retry on failure, search, Markdown/JSON export, smart auto-scroll, and microphone dictation.
- **Intelligent Per-Character Memory** — Combines recent turns, rolling summaries, and user-approved memory notes within a configurable character budget while filtering sensitive personal data.
- **Fullscreen Interactive Voice Mode** — Uses Google Gemini Live API (via short-lived server-minted ephemeral tokens) with an audio-responsive waveform, live subtitles, mute, speaker toggle, volume, and speed controls, plus automatic fallback to browser Web Speech API and typed-to-speech mode on unsupported browsers.
- **Server-Side Rate Limiting & Security** — Enforces a configurable daily cap (default: 20 AI text requests and 15 minutes of voice allowance) using signed HTTP-only anonymous session cookies, IP-based checks, concurrent request locks, and Redis-compatible persistent storage.
- **Progressive Web App & Accessibility** — Installable manifest, service worker for offline shell and saved-conversation reading (never caching `/api/*`), light/dark/system themes, reduced motion support, and WCAG 2.2 AA keyboard/focus ergonomics.

---

## Technology Stack

- **Framework**: Next.js 16 (App Router, Turbopack)
- **Language**: React 19 & TypeScript (strict mode)
- **Styling & Motion**: Tailwind CSS v4, Motion (`motion/react`), Lucide React
- **Local Persistence**: IndexedDB via Dexie.js & `dexie-react-hooks`
- **AI & Voice**: `@google/genai` (Gemini streaming + Gemini Live API), Web Audio API, Web Speech API fallback
- **Validation & Security**: Zod, `react-markdown`, `remark-gfm`, `rehype-sanitize`, CSP & security headers
- **Rate Limiting**: `@upstash/redis` (REST) with in-memory local development fallback
- **Testing**: Vitest, React Testing Library, `fake-indexeddb`

---

## Architecture Overview

```text
app/
  api/
    chat/route.ts          # Validated NDJSON streaming proxy to Google Gemini
    voice/token/route.ts   # Short-lived Gemini Live ephemeral token minting
    voice/session/route.ts # Daily voice duration accounting
    usage/route.ts         # Daily request & voice quota status
    health/route.ts        # Non-sensitive server configuration readiness
  create/page.tsx          # 3-step onboarding wizard
  chat/page.tsx            # Two-panel desktop / drawer mobile workspace
  settings/page.tsx        # Appearance, audio, conversation, usage & data controls
  guide/page.tsx           # 10-step user guide & fictional AI disclosure
  privacy/page.tsx         # Local-first storage & Gemini transmission notice
components/                # Modular UI, onboarding, character, chat, voice & settings views
lib/
  ai/                      # Gemini SDK client, dynamic prompt builder, memory extractor
  database/                # Dexie schema versioning & CRUD/export/import repository
  memory/                  # Token/character context-budget selector
  rate-limit/              # Signed anonymous session cookies & Redis/memory limiter
  audio/                   # Gemini Live PCM16 WebSocket client & Web Speech fallback
  validation/              # Zod schemas for forms, API requests & JSON imports
  security/                # Sensitive PII detection & input sanitization
config/                    # Partner types, personalities, voices, languages & limits
hooks/                     # Reactive Dexie queries, streaming chat, usage & online status
public/                    # Service worker (`sw.js`) and PWA PNG icons
tests/                     # Unit, database, rate-limit, API & UI component tests
```

---

## Local Installation

```bash
git clone https://github.com/PurohitBhagyesh/Ai-Gf-Simulation.git
cd Ai-Gf-Simulation
npm install
cp .env.example .env.local
```

Populate `.env.local` with your server credentials (see below), then start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Environment Variable Configuration

Create `.env.local` from `.env.example`:

```env
GEMINI_API_KEY=
GEMINI_MODEL=gemini-4-hydrogen
GEMINI_LIVE_MODEL=gemini-4-live
RATE_LIMIT_REDIS_URL=
RATE_LIMIT_REDIS_TOKEN=
DAILY_MESSAGE_LIMIT=20
DAILY_VOICE_MINUTES_LIMIT=15
SESSION_SECRET=
ALLOWED_ORIGIN=
```

### Gemini API Setup

1. Obtain an API key from [Google AI Studio](https://aistudio.google.com/).
2. Set `GEMINI_API_KEY` in `.env.local` (never prefix with `NEXT_PUBLIC_`).
3. Set `GEMINI_MODEL` to your preferred text streaming model (e.g. `gemini-4-hydrogen` or `gemini-3.8-flash`) and `GEMINI_LIVE_MODEL` to a Live-compatible native audio model (e.g. `gemini-4-live`).

### Rate-Limit Storage Setup

- **Production (Recommended)**: Provision an [Upstash Redis](https://upstash.com/) database and set `RATE_LIMIT_REDIS_URL` and `RATE_LIMIT_REDIS_TOKEN`. Counters update atomically via Lua scripts and expire automatically at midnight UTC.
- **Local Development**: If `RATE_LIMIT_REDIS_URL` and `RATE_LIMIT_REDIS_TOKEN` are omitted, the server automatically falls back to a process-level in-memory store.

---

## Development & Verification Commands

```bash
npm run dev        # Start Next.js development server
npm run lint       # Run ESLint
npm run typecheck  # Run TypeScript compiler checks (strict mode)
npm run test       # Run Vitest unit, DB, API & component tests
npm run build      # Create production Next.js build
npm run start      # Serve production build locally
```

---

## Vercel Deployment

1. Push your repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/).
3. Configure `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_LIVE_MODEL`, `RATE_LIMIT_REDIS_URL`, `RATE_LIMIT_REDIS_TOKEN`, and a strong random `SESSION_SECRET` in Vercel Project Settings → Environment Variables.
4. Deploy. All API routes run on the standard Node.js runtime with streaming enabled.

---

## Local Database & Privacy

- **IndexedDB Tables (Dexie v1)**: `characters`, `messages`, `memories`, `settings`, `drafts`, and `usageMeta` live locally in your browser.
- **Data Transmission**: This application is **not** offline-only or end-to-end encrypted. Generating AI responses or live voice audio transmits character configuration, approved memories, rolling summaries, and recent context to Google Gemini via server-side endpoints.
- **Browser Data Warning**: Clearing browser site data permanently erases locally saved characters and chats unless you export a JSON backup from **Settings**.
- **Anonymous Rate Limiting**: Without user accounts, server-side rate limiting is best-effort using signed HTTP-only cookies combined with hashed IP tracking.

---

## Browser Compatibility

| Feature | Chrome / Edge (Desktop & Android) | Safari (macOS & iOS) | Firefox |
| --- | --- | --- | --- |
| Text Chat & IndexedDB | Full support | Full support | Full support |
| Gemini Live Voice (WebSocket + Web Audio) | Full support (mic permission required) | Supported on modern Safari with mic permission | Full support |
| Browser Speech Synthesis (Read Aloud) | Full support | Full support | Full support |
| Browser Speech Dictation Fallback | Supported (`webkitSpeechRecognition`) | Limited on iOS Safari; degrades to typed-to-speech fallback | Limited; degrades to typed-to-speech fallback |

---

## Known Limitations

- Live Gemini AI responses and Gemini Live audio sessions cannot be executed offline; offline mode only allows reading saved histories and managing local settings/exports.
- Available browser speech synthesis voices depend on the user's OS and browser; if a matching female voice is unavailable on a device, the system default voice is used instead.
- Anonymous rate limiting without authentication cannot reliably distinguish different people sharing a single public IP address.
- Live API verification requires valid `GEMINI_API_KEY` and `RATE_LIMIT_REDIS_*` credentials at runtime.

---

## Project Roadmap

- Custom AudioWorklet processor to replace `ScriptProcessorNode` for ultra-low-latency microphone capture in Gemini Live sessions.
- Optional encrypted JSON backup passphrase wrapping for portable exports.
- Multi-turn memory summarization via an opt-in lightweight background model pass.

---

## Credits & Author

- **Author**: Purohit Bhagyesh
- **Repository**: [https://github.com/PurohitBhagyesh/Ai-Gf-Simulation](https://github.com/PurohitBhagyesh/Ai-Gf-Simulation)
- **Portfolio**: [https://purohitbhagyesh.devs.li](https://purohitbhagyesh.devs.li)
- **Design Reference**: UI craft principles informed by [Unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).

## License & Community

- Licensed under the [MIT License](LICENSE).
- Contributions are welcome — please review [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
- To report a security issue privately, see [SECURITY.md](SECURITY.md).
