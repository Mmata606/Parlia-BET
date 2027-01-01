# Security Policy

**ParliaBet®** (in partnership with **[Khoding Technologies®](https://github.com/khodingtech)**) takes security and data integrity seriously.

## Supported Versions

| Version | Supported |
| :--- | :---: |
| `0.1.x` (Platform v3.0 / `main`) | Yes |

## Security Architecture Baseline

- **Zero-key public feeds:** No paid third-party sports API secrets (`API_FOOTBALL_KEY`, `FOOTBALL_DATA_KEY`, `ODDS_API_KEY`) are required or stored in this repository.
- **Environment hygiene:** Only sanitized configuration templates live in `.env.example`. Local secrets must remain in untracked `.env.local` or deployment environment variables.
- **Strict external image allowlist:** Player and manager images are restricted to HTTPS URLs from verified public hosts (`upload.wikimedia.org`, `thumb.wikimedia.org`, `commons.wikimedia.org`, `r2.thesportsdb.com`, `www.thesportsdb.com`, `a.espncdn.com`, `secure.espncdn.com`).
- **Safe attribution & rendering:** External text metadata is stripped of HTML tags and control characters before rendering.
- **HTTP security headers:** `X-Content-Type-Options`, `Referrer-Policy`, `Strict-Transport-Security`, and `Permissions-Policy` are configured in `next.config.mjs`.

## Reporting a Vulnerability

Please **do not** disclose security vulnerabilities in public GitHub issues.

1. Use **GitHub Private Vulnerability Reporting** (`Security` tab → `Report a vulnerability` on [Mmata606/parliabet](https://github.com/Mmata606/parliabet/security)), **or**
2. Email the maintainers directly at **`majoroglen62@gmail.com`** with:
   - Affected file, route, or workflow
   - Steps to reproduce or proof of concept
   - Impact assessment and suggested remediation (if available)

We aim to acknowledge reports within **72 hours** and coordinate a fix before public disclosure.
