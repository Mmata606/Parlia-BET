# ParliaBet® Architecture

**ParliaBet®** (built in partnership with **[Khoding Technologies®](https://github.com/khodingtech)**) is structured as a modular **Next.js 16 App Router** application operating strictly on zero-key public data sources.

## Application Layers

### 1. App Router Pages (`app/`)

- **Core Matchday:** `/` (3-column dashboard), `/fixtures`, `/live`, `/standings`, `/competitions`, `/competitions/[slug]`
- **Match & Entity Intelligence:** `/match/[id]` (Overview, Stats, Lineups, Markets, Table, News), `/teams`, `/team/[id]`, `/players`, `/players/[id]`, `/players/compare`
- **Predictions & Context:** `/predictions`, `/card`, `/plus-one`, `/performance`, `/news`, `/wire`, `/weather`, `/watch`, `/search`
- **Account, Preferences & Policy:** `/my-bets`, `/saved`, `/settings`, `/notifications`, `/profile`, `/methodology`, `/how-it-works`, `/responsible-play`, `/privacy`, `/terms`
- **Developer Console:** `/dev` (optional `DEV_CONSOLE_PIN` or first-run claim form)

### 2. Intelligence Engines (`lib/`)

- **`lib/ppi/` & `lib/engine/`** — Calibrated probabilistic match prediction (`PPI 3.0-Ens`) verified via deterministic walk-forward backtesting on **3,503 historical ESPN matches** (legacy baseline ECE `0.1142` / Log Loss `1.1645` → calibrated ECE `0.0177` / Log Loss `1.0087`).
- **`lib/pni/`** — News Intelligence Engine aggregating match/entity news with explicit source attribution and `pni-salt-contract/1.0.0` evaluation (`conditional-offline-only`).
- **`lib/providers/`** — Zero-key feed adapters for ESPN public endpoints and OpenFootball datasets.

### 3. Player Imagery Pipeline (`lib/players/`)

1. **TheSportsDB public v1 (`123`)** is queried first through a rate-paced queue (`380ms` spacing) for player cutouts, portraits, preferred foot, and height.
2. **Wikidata & Wikimedia Commons** act as fallback through a separate paced queue (`220ms` spacing), resolving `P18` image claims to verified `thumb.wikimedia.org` / `upload.wikimedia.org` thumbnails.
3. **Strict Identity Verification (`identity.ts`):** Requires normalized name match, football/soccer role check, club token overlap when available, and HTTPS host allowlisting.
4. **Confirmed-Only Caching (`sources.ts`):** Stores verified hits for `72h` and confirmed misses for `6h` while retrying `429`, timeouts, and MediaWiki HTTP `200` `{ error }` responses without poisoning the cache.
5. **Honest Fallback:** Unverified profiles always render a neutral silhouette.

## Design System

- **Canvas:** High-contrast obsidian (`#060906`) with frosted smoked-glass surfaces and acid-lime accents (`#B9FF32`).
- **Official Brand Marks (`public/`):** `parliabet-logo.svg` (dark mode), `parliabet-logo-light.svg` (light mode), `parliabet-icon.svg`, and `parliabet-monogram.svg`.
