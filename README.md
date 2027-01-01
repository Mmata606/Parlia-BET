<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./public/parliabet-logo.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./public/parliabet-logo-light.svg" />
  <img alt="ParliaBet®" src="./public/parliabet-logo.svg" width="320" />
</picture>

# ParliaBet®

**Transparent football analytics, calibrated match predictions, and verified player intelligence — built with zero paid API keys.**

In strategic partnership with **[Khoding Technologies®](https://github.com/khodingtech)** · Project Partner & Co-Founder of ParliaBet®

<p align="center">
  <a href="https://github.com/Mmata606/parliabet/releases"><img src="https://img.shields.io/badge/version-0.1.0_(Platform_v3.0)-B9FF32?style=for-the-badge&labelColor=080B10" alt="Version 0.1.0 / Platform v3.0" /></a>
  <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-16.5-FFFFFF?style=for-the-badge&logo=next.js&logoColor=FFFFFF&labelColor=080B10" alt="Next.js 16.5" /></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=61DAFB&labelColor=080B10" alt="React 19" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=FFFFFF&labelColor=080B10" alt="TypeScript 5.7" /></a>
  <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS-4-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8&labelColor=080B10" alt="Tailwind CSS 4" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-B9FF32?style=for-the-badge&labelColor=080B10" alt="MIT License" /></a>
</p>

<p align="center">
  <a href="https://github.com/Mmata606/parliabet/actions/workflows/ci.yml"><img src="https://github.com/Mmata606/parliabet/actions/workflows/ci.yml/badge.svg" alt="CI Status" /></a>
  <a href="https://github.com/Mmata606/parliabet/actions/workflows/security.yml"><img src="https://github.com/Mmata606/parliabet/actions/workflows/security.yml/badge.svg" alt="Security Checks" /></a>
  <a href="https://github.com/khodingtech"><img src="https://img.shields.io/badge/Partner-Khoding_Technologies%C2%AE-B9FF32?labelColor=080B10" alt="Khoding Technologies® Partner" /></a>
  <a href="https://github.com/Mmata606/parliabet/graphs/contributors"><img src="https://img.shields.io/github/contributors/Mmata606/parliabet?color=B9FF32&labelColor=080B10" alt="Contributors" /></a>
</p>

<p align="center">
  <a href="#overview">Overview</a> ·
  <a href="./docs/ARCHITECTURE.md">Documentation</a> ·
  <a href="#getting-started">Getting Started</a> ·
  <a href="./CHANGELOG.md">Releases</a> ·
  <a href="./SECURITY.md">Security</a> ·
  <a href="./CONTRIBUTING.md">Contributing</a> ·
  <a href="./LICENSE">License</a>
</p>

</div>

---

## Overview

**ParliaBet®** is a multi-page football analytics and prediction intelligence web application designed for speed, transparency, and verifiable data integrity. Built on **Next.js App Router**, **React 19**, **TypeScript**, and **Tailwind CSS v4**, it operates on a **zero-key public data architecture** — no paid sports API secrets are required to run fixtures, standings, news intelligence, or verified player imagery.

### Partnership

<table>
  <tr>
    <td><strong>ParliaBet®</strong></td>
    <td><a href="https://github.com/Mmata606/parliabet">github.com/Mmata606/parliabet</a></td>
    <td>Platform Owner &amp; Lead Product</td>
  </tr>
  <tr>
    <td><strong>Khoding Technologies®</strong></td>
    <td><a href="https://github.com/khodingtech">github.com/khodingtech</a></td>
    <td>Project Partner &amp; Co-Founder</td>
  </tr>
</table>

---

## Key Capabilities

- **Multi-Page Matchday Architecture** — Dedicated routes for Home (`/`), Fixtures (`/fixtures`), Live Scores (`/live`), Match Centre (`/match/[id]` with Overview, Stats, Lineups, Markets, Table, and News tabs), Predictions (`/predictions`), Standings (`/standings`), Competitions (`/competitions`), Teams (`/teams`, `/team/[id]`), Weather (`/weather`), Watch (`/watch`), and Global Search (`/search`).
- **Prediction Intelligence Engine (PPI 3.0-Ens)** — Calibrated probabilistic modeling evaluated via walk-forward backtesting on **3,503 historical ESPN matches**, improving expected calibration error from `0.1142` (legacy baseline) to `0.0177` (`Log Loss 1.1645 → 1.0087`).
- **News Intelligence Engine (PNI)** — Structured match and entity news feeds with explicit attribution, filtering, and zero fabricated headlines.
- **Verified Player Imagery & Profiles (`/players`)** — Zero-key player and manager photo pipeline combining **TheSportsDB** public cutouts (`123`) and **Wikidata / Wikimedia Commons** (`thumb.wikimedia.org` / `upload.wikimedia.org`) with strict homonym rejection, HTTPS host allowlisting, rate pacing, confirmed-only caching, and neutral silhouette fallbacks.
- **Frosted Smoked-Glass Design System** — High-contrast obsidian canvas (`#060906`) with lime-halo glass surfaces, official PB monogram SVG branding, responsive desktop sidebar, and compact mobile matchday layouts.

---

## Zero-Key Data Providers

| Domain | Sources | API Key Required |
| :--- | :--- | :---: |
| Fixtures, Live Scores & Standings | ESPN public feeds, OpenFootball | No |
| Player Cutouts & Metadata | TheSportsDB public v1 (`123`) | No |
| Player & Coach Portraits | Wikidata & Wikimedia Commons | No |
| Weather & Context | Public weather/feed adapters | No |

> **Data Integrity Policy:** ParliaBet® never fabricates player photos, statistics, news articles, or performance metrics. When an external provider cannot verify a match safely, the UI explicitly displays neutral fallbacks or empty states.

---

## Getting Started

### Prerequisites

- **Node.js** `22+` (or **Bun** `1.2+` for frozen lockfile installs)

### Installation

```bash
git clone https://github.com/Mmata606/parliabet.git
cd parliabet
bun install --frozen-lockfile
```

### Environment Variables

Copy the example environment file if you want to configure the optional Developer Console PIN:

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
| :--- | :---: | :--- |
| `DEV_CONSOLE_PIN` | No | Optional PIN for `/dev`. Leave blank to use the first-run claim form inside `/dev`. |

### Scripts

```bash
bun run dev        # Start Next.js dev server on port 3000
bun run typecheck  # Run TypeScript type verification (tsc --noEmit)
bun run test       # Run Vitest suite (7 suites, 64 tests)
bun run build      # Build production Next.js standalone bundle
bun run start      # Start production server
```

---

## Repository Structure

```text
parliabet/
├── app/                   # Next.js App Router pages and API routes
│   ├── api/               # Search, player photos, feeds, and dev endpoints
│   ├── match/[id]/        # Tabbed Match Centre (Overview, Stats, Lineups, Markets, Table, News)
│   ├── players/           # Searchable directory, [id] profiles, and head-to-head compare
│   └── ...                # Fixtures, live, standings, predictions, news, settings, legal
├── components/            # Modular UI components, glass surfaces, app shell, and charts
├── lib/
│   ├── engine/            # Core match prediction calculations
│   ├── players/           # Zero-key player image pipeline, identity matching & directory
│   ├── pni/               # News Intelligence Engine & SALT v2.0.0 contract assessment
│   ├── ppi/               # PPI 3.0-Ens calibration & walk-forward backtest tests
│   └── providers/         # Multi-provider public feed adapters
├── docs/                  # Architecture & technical documentation
├── public/                # Official ParliaBet® SVG brand marks & icons
└── .github/               # CI/Security workflows, CODEOWNERS, Dependabot & templates
```

---

## Documentation & Governance

| Document | Description |
| :--- | :--- |
| [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) | Route architecture, intelligence engines, and provider pipelines |
| [`CHANGELOG.md`](./CHANGELOG.md) | Release notes and platform milestones |
| [`SECURITY.md`](./SECURITY.md) | Vulnerability reporting policy and security baseline |
| [`CONTRIBUTING.md`](./CONTRIBUTING.md) | Development workflow, testing rules, and pull request checklist |
| [`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md) | Community standards for contributors |
| [`LICENSE`](./LICENSE) | MIT License |

---

## Responsible Play

ParliaBet® is an **analytics, research, and informational platform**. It does not accept wagers, process payments, or guarantee sporting outcomes. Please use sports statistics responsibly.

---

<div align="center">

Built by **ParliaBet®** in partnership with **[Khoding Technologies®](https://github.com/khodingtech)**

Licensed under the [MIT License](./LICENSE)

</div>
