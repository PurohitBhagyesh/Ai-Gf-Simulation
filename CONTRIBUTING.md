# Contributing to AI GF Simulation

Thank you for taking the time to contribute to **AI GF Simulation**.

## Getting Started

1. Fork the repository and clone your fork:

   ```bash
   git clone https://github.com/PurohitBhagyesh/Ai-Gf-Simulation.git
   cd Ai-Gf-Simulation
   ```

2. Install dependencies and prepare your environment file:

   ```bash
   npm install
   cp .env.example .env.local
   ```

3. Run the development server:

   ```bash
   npm run dev
   ```

## Development Standards

- **TypeScript**: Strict mode is enabled (`"strict": true`). Avoid `any` and keep domain schemas aligned with [lib/validation/schemas.ts](lib/validation/schemas.ts).
- **UI & Design System**: Follow the Salmon Pink (`#FCB5AC`) and Teal Green (`#3D5B59`) palette and Unslop craft rules—avoid gradients, decorative glows, emoji navigation icons, and arbitrary off-grid spacing.
- **Safety & Privacy**:
  - Never expose `GEMINI_API_KEY`, `RATE_LIMIT_REDIS_TOKEN`, or `SESSION_SECRET` to client bundles or commit `.env.local`.
  - Keep character interactions respectful, adult, fictional, and free of manipulative or dependency-encouraging behaviour.
  - Ensure automated memory extraction continues filtering sensitive personal information.
- **Accessibility**: Maintain WCAG 2.2 AA contrast, keyboard navigation, focus states, and `prefers-reduced-motion` support.

## Required Checks Before Opening a Pull Request

All pull requests must pass:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

## Pull Request Process

1. Create a descriptive feature or fix branch from `main`.
2. Keep commits focused using Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`).
3. Update `README.md` or tests whenever behaviour, environment variables, or schemas change.
4. Complete the pull request template checklist before requesting review.
