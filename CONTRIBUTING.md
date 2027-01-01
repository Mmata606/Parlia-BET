# Contributing to ParliaBet®

Thank you for contributing to **ParliaBet®**, built in partnership with **[Khoding Technologies®](https://github.com/khodingtech)**.

## Development Workflow

1. **Fork or branch** from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
2. **Install dependencies:**
   ```bash
   bun install --frozen-lockfile
   ```
3. **Make focused, well-typed changes** following existing Next.js App Router, React 19, and Tailwind CSS v4 conventions.
4. **Verify before opening a pull request:**
   ```bash
   bun run typecheck
   bun run test
   bun run build
   ```
5. **Open a Pull Request** targeting `main` and complete the PR checklist.

## Engineering Standards

- **Zero-key policy:** Do not introduce mandatory paid API keys or commit secrets.
- **No fabricated data:** Never invent player photos, match statistics, news, or backtest metrics. Use honest empty states or neutral silhouettes when external feeds cannot verify a record.
- **Identity safety:** Any change to `lib/players/` must preserve strict homonym rejection and the HTTPS host allowlist.
- **Accessibility & contrast:** Maintain legible text contrast across the dark obsidian glassmorphism theme and support responsive mobile, tablet, and desktop layouts.

## Partner Collaboration

**Khoding Technologies®** (`@khodingtech`) is a project partner and co-owner listed in `.github/CODEOWNERS`. All changes to shared infrastructure, prediction engines, or security policies require maintainer review before merge.
