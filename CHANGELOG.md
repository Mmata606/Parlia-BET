# Changelog

All notable changes to **ParliaBet®** (in partnership with **[Khoding Technologies®](https://github.com/khodingtech)**) are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and package versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] — Platform v3.0 (2027-01-01)

### Added

- **Zero-key public data architecture** removing all mandatory paid sports API keys (`API_FOOTBALL_KEY`, `FOOTBALL_DATA_KEY`, `API_FOOTBALL_PLAN`, `ODDS_API_KEY`).
- **Verified player imagery & profiles** (`/players`, `/players/[id]`, `/players/compare`) powered by TheSportsDB public cutouts (`123`) and Wikidata/Wikimedia Commons portraits with strict homonym matching, HTTPS host allowlisting, rate pacing, and neutral silhouette fallbacks.
- **Global search** (`/search` and `/api/search`) across matches, competitions, teams, and players.
- **Tabbed Match Centre** (`/match/[id]`) with Overview, Stats, Lineups, Markets, Table, and News tabs.
- **Frosted smoked-glass design system** with official **ParliaBet®** PB monogram SVG brand assets (dark and light theme variants).
- **Professional repository governance**: `README.md`, `LICENSE` (MIT), `SECURITY.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `docs/ARCHITECTURE.md`, `.github/CODEOWNERS`, Dependabot, issue/PR templates, and GitHub Actions CI & Security workflows.

### Fixed

- **Wikimedia Commons thumbnail host allowlist**: Added `thumb.wikimedia.org` to `ALLOWED_IMAGE_HOSTS` so Commons `thumburl` portraits are verified instead of dropped.
- **Negative-cache poisoning prevention**: Paced TheSportsDB/Wikidata request queues, treated MediaWiki HTTP `200` `{ error }` payloads as retryable transient failures, and cached only confirmed outcomes (lifting verified live coverage on the 12-player probe from 1/12 to 10/12).

### Verified

- TypeScript typecheck (`tsc --noEmit`) passing.
- Vitest suite passing (`7/7` test files, `64/64` tests), including the deterministic 3,503-match ESPN walk-forward backtest.
- Production Next.js build passing cleanly.
