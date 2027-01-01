import { beforeEach, describe, expect, it } from 'vitest'
import { sanitizeProviderError } from './adapters'
import {
  LEAGUE_PROVIDER_MAP,
  canonicalMatchId,
  canonicalTeamId,
  fetchUnifiedFixtures,
  getProviderHealthReport,
  normalizeTeamSlug,
  resetCacheForTests,
} from './index'

describe('keyless public football data layer', () => {
  beforeEach(() => {
    resetCacheForTests()
  })

  it('normalizes team aliases into identical canonical team and match IDs', () => {
    expect(normalizeTeamSlug('Man Utd')).toBe('manchester-united')
    expect(normalizeTeamSlug('Manchester United FC')).toBe('manchester-united')
    expect(normalizeTeamSlug('PSG')).toBe('paris-saint-germain')
    expect(normalizeTeamSlug('FC Internazionale Milano')).toBe('inter-milan')

    expect(canonicalTeamId('eng.1', 'Man City')).toBe(
      canonicalTeamId('eng.1', 'Manchester City FC'),
    )
    expect(
      canonicalMatchId('eng.1', 2026, 'Man Utd', 'Spurs', '2026-11-08T15:00:00Z'),
    ).toBe(
      canonicalMatchId(
        'eng.1',
        2026,
        'Manchester United FC',
        'Tottenham Hotspur',
        '2026-11-08T15:00:00Z',
      ),
    )
  })

  it('maps supported competitions to OpenFootball public JSON schedules', () => {
    const required = [
      'eng.1',
      'eng.2',
      'esp.1',
      'ita.1',
      'ger.1',
      'fra.1',
      'por.1',
      'ned.1',
      'bra.1',
      'uefa.champions',
      'conmebol.libertadores',
      'uefa.euro',
      'fifa.world',
    ]
    for (const slug of required) {
      const m = LEAGUE_PROVIDER_MAP[slug]
      expect(m).toBeDefined()
      expect(m.openFootballFile.endsWith('.json')).toBe(true)
    }
  })

  it('redacts tokens and hex keys from error strings and reports only keyless providers', () => {
    const cleaned = sanitizeProviderError(
      'Failed token: deadbeef1234567890abcdef12345678 apiKey=secret999',
    )
    expect(cleaned).not.toContain('deadbeef1234567890abcdef12345678')
    expect(cleaned).not.toContain('secret999')

    const report = getProviderHealthReport()
    expect(report.providers.map((p) => p.id)).toEqual(['espn', 'openfootball'])
    expect(report.providers.every((p) => !p.requiresKey && p.configured)).toBe(true)
  })

  it('serves fixtures from public OpenFootball with zero API keys', async () => {
    const result = await fetchUnifiedFixtures('eng.1', 2024)
    expect(['openfootball', 'snapshot']).toContain(result.provider)
    expect(Array.isArray(result.data)).toBe(true)
    if (result.provider === 'openfootball' && result.freshness === 'live') {
      expect(result.data.length).toBeGreaterThan(300)
    }
  })
})
