export const PNI_SALT_ASSESSMENT = {
  evaluatedAt: '2026-12-30',
  saltRepository: 'https://github.com/khodingtech/SALT',
  saltTag: 'v2.0.0',
  verdict: 'conditional-offline-only' as const,
  requiredForRuntime: false,
  pythonDependencyAdded: false,
  contractVersion: 'pni-salt-contract/1.0.0',
  summary:
    'SALT v2.0.0 is NOT forced into the Node.js web runtime. Live RSS parsing, entity disambiguation, deduplication, clustering, caching, and search execute natively in TypeScript in a few milliseconds without Python subprocess overhead. A versioned JSON snapshot contract is preserved for optional offline/local batch archiving.',
  capabilities: [
    {
      capability: 'News data normalisation',
      verdict: 'native-typescript',
      reason: 'Native TypeScript XML/Atom/JSON parsers handle sanitization, URL validation, and timestamp strictness directly with zero subprocess cost.',
    },
    {
      capability: 'Duplicate detection workflows',
      verdict: 'native-typescript',
      reason: 'Canonical URL/title fingerprints and token-overlap clustering execute in-memory in <5 ms per refresh.',
    },
    {
      capability: 'Historical archiving',
      verdict: 'optional-offline-salt',
      reason: 'Bounded JSONL archive serves the preview container; SALT Data/Store SQLite snapshots can consume exported pni-1.0.0 batches offline without affecting live serving.',
    },
    {
      capability: 'Batch processing',
      verdict: 'optional-offline-salt',
      reason: 'Offline historical backfills benefit from SALT checkpointing; live 5-minute refresh stays native.',
    },
    {
      capability: 'Caching',
      verdict: 'native-typescript',
      reason: 'Shared in-memory + /tmp disk cache with 5-minute TTL and request deduplication works natively in Next.js.',
    },
    {
      capability: 'Document search',
      verdict: 'native-typescript',
      reason: 'In-memory filtered search across 100–400 clustered headlines is sub-millisecond.',
    },
    {
      capability: 'Workflow recovery',
      verdict: 'native-typescript',
      reason: 'Per-source timeout, exponential retry backoff, circuit-style health tracking, and stale-cache failover keep the site running if feeds fail.',
    },
  ],
} as const
