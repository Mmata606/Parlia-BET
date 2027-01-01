import { describe, expect, it } from 'vitest'
import {
  computeCoverageStats,
  getImageProviderStatuses,
  getSeedPlayers,
} from './directory'
import {
  canonicalPlayerSlug,
  emptyPlayerImage,
  formatImageSourceLabel,
  isAllowedImageUrl,
  namesMatchStrictly,
  sanitizeAttribution,
  verifyCandidateIdentity,
} from './identity'

describe('real player imagery and identity layer', () => {
  it('enforces HTTPS allowlist for player image hosts', () => {
    expect(isAllowedImageUrl('https://upload.wikimedia.org/wikipedia/commons/a/ab/Saka.jpg')).toBeTruthy()
    expect(isAllowedImageUrl('https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Saka.jpg/500px-Saka.jpg')).toBeTruthy()
    expect(isAllowedImageUrl('https://r2.thesportsdb.com/images/media/player/cutout/abc.png')).toBeTruthy()
    expect(isAllowedImageUrl('http://upload.wikimedia.org/wikipedia/commons/a/ab/Saka.jpg')).toBeNull()
    expect(isAllowedImageUrl('https://evil.example.com/fake.jpg')).toBeNull()
    expect(isAllowedImageUrl('javascript:alert(1)')).toBeNull()
  })

  it('strips HTML and avoids duplicate provider names in attribution labels', () => {
    expect(sanitizeAttribution('<b>John Doe</b>\nCC BY-SA 4.0')).toBe('John Doe CC BY-SA 4.0')
    expect(
      formatImageSourceLabel({
        url: 'https://r2.thesportsdb.com/images/media/player/cutout/test.png',
        source: 'thesportsdb',
        kind: 'cutout',
        verified: true,
        attribution: 'TheSportsDB community artwork',
        license: 'TheSportsDB free public tier',
        fetchedAt: new Date().toISOString(),
      }),
    ).toBe('Verified photo via TheSportsDB · community artwork')
  })

  it('strictly matches canonical names and rejects homonyms or non-footballers', () => {
    expect(canonicalPlayerSlug('Martin Ødegaard')).toBe('martin-odegaard')
    expect(namesMatchStrictly('Bukayo Saka', 'Bukayo Saka')).toBe(true)
    expect(namesMatchStrictly('Vinicius Junior', 'Vinícius Júnior')).toBe(true)
    expect(namesMatchStrictly('John Smith', 'Adam Smith')).toBe(false)

    expect(
      verifyCandidateIdentity({
        targetName: 'Bukayo Saka',
        targetClub: 'Arsenal',
        candidateName: 'Bukayo Saka',
        candidateSport: 'Soccer',
        candidateTeam: 'Arsenal',
      }),
    ).toBe(true)

    expect(
      verifyCandidateIdentity({
        targetName: 'Bukayo Saka',
        targetClub: 'Arsenal',
        candidateName: 'Bukayo Saka',
        candidateSport: 'Basketball',
      }),
    ).toBe(false)

    expect(
      verifyCandidateIdentity({
        targetName: 'Michael Owen',
        candidateName: 'Michael Owen',
        candidateDescription: 'American actor and musician',
      }),
    ).toBe(false)
  })

  it('reports zero-key providers only and calculates coverage stats honestly', () => {
    const providers = getImageProviderStatuses()
    expect(providers.every((p) => !p.requiresKey)).toBe(true)

    const seeds = getSeedPlayers()
    expect(seeds.some((p) => p.region === 'south-africa')).toBe(true)
    expect(seeds.some((p) => p.region === 'international')).toBe(true)

    const withOnePhoto = seeds.map((p, idx) =>
      idx === 0
        ? {
            ...p,
            image: {
              ...emptyPlayerImage(),
              url: 'https://upload.wikimedia.org/wikipedia/commons/test.jpg',
              source: 'wikimedia' as const,
              kind: 'portrait' as const,
              verified: true,
            },
          }
        : p,
    )
    const stats = computeCoverageStats(withOnePhoto)
    expect(stats.total).toBe(seeds.length)
    expect(stats.withVerifiedPhoto).toBe(1)
    expect(stats.bySource.wikimedia).toBe(1)
  })
})
