# Security Policy

## Supported Versions

Only the latest state of the `main` branch is actively supported with security updates.

| Version / Branch | Supported |
| --- | --- |
| `main` | Yes |
| Older snapshots | No |

## Security Architecture

- **Server-Side Secrets**: `GEMINI_API_KEY`, `RATE_LIMIT_REDIS_TOKEN`, and `SESSION_SECRET` are used exclusively inside server-side API routes (`app/api/*`) and are never exposed to browser code.
- **Live Voice Ephemeral Tokens**: Live voice sessions mint single-use, short-lived ephemeral tokens server-side via `/api/voice/token` with `liveConnectConstraints`.
- **Input & Output Protection**:
  - All API requests and JSON imports are validated at runtime with Zod.
  - Markdown output is sanitized via `rehype-sanitize` without raw HTML execution.
  - Security headers (`Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`) are configured in `next.config.ts`.
- **Local Data Scope**: Character profiles, conversations, and memories reside locally in IndexedDB. Prompts and context budgets sent to generate replies are transmitted to Google Gemini.

## Reporting a Vulnerability

If you discover a security vulnerability, please **do not** open a public GitHub issue with exploit details.

Instead:
1. Contact the repository maintainer via GitHub Private Vulnerability Reporting (Security tab → **Report a vulnerability**) on `https://github.com/PurohitBhagyesh/Ai-Gf-Simulation`, or reach out via [https://purohitbhagyesh.devs.li](https://purohitbhagyesh.devs.li).
2. Include a clear description of the issue, reproduction steps, affected files or routes, and potential impact.

We will acknowledge reports promptly and work to verify and patch confirmed issues before public disclosure.
