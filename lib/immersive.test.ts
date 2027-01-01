import { describe, expect, it } from 'vitest'
import { findVerifiedStadium, VERIFIED_STADIUMS } from './weather/stadiums'
import { OFFICIAL_BROADCASTERS, parseYouTubeAtom } from './watch/provider'

describe('Weather Intelligence — verified stadium lookup', () => {
  it('resolves South African and European stadiums by id', () => {
    const fnb = findVerifiedStadium({ id: 'fnb-stadium' })
    expect(fnb).not.toBeNull()
    expect(fnb?.country).toBe('South Africa')
    expect(fnb?.lat).toBeCloseTo(-26.2348, 3)

    const anfield = findVerifiedStadium({ id: 'anfield' })
    expect(anfield).not.toBeNull()
    expect(anfield?.city).toBe('Liverpool')
  })

  it('matches accented venue names and club names case-insensitively', () => {
    const bernabeu = findVerifiedStadium({ venue: 'Estadio Santiago Bernabéu' })
    expect(bernabeu?.id).toBe('santiago-bernabeu')

    const sundowns = findVerifiedStadium({ homeTeam: 'Mamelodi Sundowns' })
    expect(sundowns?.id).toBe('loftus-versfeld')
  })

  it('returns null for unknown or unverified venues instead of fabricating coordinates', () => {
    expect(findVerifiedStadium({ venue: 'Imaginary Park Stadium' })).toBeNull()
    expect(findVerifiedStadium({ homeTeam: 'Unknown Town FC' })).toBeNull()
    expect(findVerifiedStadium({})).toBeNull()
  })

  it('keeps all verified stadium coordinates within valid WGS84 bounds', () => {
    for (const stadium of VERIFIED_STADIUMS) {
      expect(stadium.lat).toBeGreaterThanOrEqual(-90)
      expect(stadium.lat).toBeLessThanOrEqual(90)
      expect(stadium.lon).toBeGreaterThanOrEqual(-180)
      expect(stadium.lon).toBeLessThanOrEqual(180)
    }
  })
})

describe('Watch Centre — official YouTube Atom parsing & rights-holder directory', () => {
  const sampleCfg = {
    id: 'yt-fifa',
    channelName: 'FIFA',
    channelId: 'UCpcTrCXblq78GZrTUTLWeBw',
    competitionTag: 'FIFA Competitions',
    region: 'international' as const,
    geoNote: 'Global official channel.',
  }

  it('parses valid Atom entries into privacy-enhanced youtube-nocookie embeds', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
      <feed xmlns:yt="http://www.youtube.com/xml/schemas/2015">
        <entry>
          <yt:videoId>dQw4w9WgXcQ</yt:videoId>
          <title>Extended Highlights: Final Goals &amp; Moments</title>
          <published>2026-12-20T18:00:00+00:00</published>
        </entry>
        <entry>
          <yt:videoId>AbCdEf12345</yt:videoId>
          <title>Full Match Replay: Classic Encounter</title>
          <published>2026-12-19T15:00:00+00:00</published>
        </entry>
        <entry>
          <yt:videoId>bad-id</yt:videoId>
          <title>Should be skipped due to invalid video id</title>
          <published>2026-12-18T12:00:00+00:00</published>
        </entry>
      </feed>`

    const items = parseYouTubeAtom(xml, sampleCfg)
    expect(items).toHaveLength(2)
    expect(items[0].embedUrl).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ')
    expect(items[0].url).toBe('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
    expect(items[0].title).toBe('Extended Highlights: Final Goals & Moments')
    expect(items[0].kind).toBe('highlight')
    expect(items[1].kind).toBe('replay')
  })

  it('rejects unsafe XML declarations containing DOCTYPE or ENTITY', () => {
    const xxe = `<!DOCTYPE feed [<!ENTITY xxe "boom">]><feed></feed>`
    expect(() => parseYouTubeAtom(xxe, sampleCfg)).toThrow(/unsafe XML/i)
  })

  it('enforces HTTPS URLs and never claims embed support for DRM/unavailable portals', () => {
    for (const broadcaster of OFFICIAL_BROADCASTERS) {
      expect(broadcaster.url.startsWith('https://')).toBe(true)
      if (broadcaster.liveFeedStatus !== 'verified-rss') {
        expect(broadcaster.embedSupported).toBe(false)
      }
    }
    const sabcPlus = OFFICIAL_BROADCASTERS.find((b) => b.id === 'sabc-plus')
    const superSport = OFFICIAL_BROADCASTERS.find((b) => b.id === 'supersport')
    expect(sabcPlus?.embedSupported).toBe(false)
    expect(superSport?.embedSupported).toBe(false)
  })
})
