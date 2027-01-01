import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { decodeEntities, stripTags } from '../format'

export type OfficialVideoItem = {
  id: string
  videoId: string
  title: string
  channelName: string
  channelId: string
  competitionTag: string
  region: 'international' | 'south-africa' | 'africa'
  url: string
  embedUrl: string
  publishedAt: string | null
  kind: 'highlight' | 'replay' | 'feature'
  allowEmbed: boolean
  geoNote: string
}

export type OfficialBroadcaster = {
  id: string
  name: string
  url: string
  region: 'international' | 'south-africa' | 'africa'
  accessType: 'Free account / ad-supported' | 'Free-to-air (South Africa)' | 'Subscription / rights-holder' | 'Official YouTube'
  embedSupported: boolean
  liveFeedStatus: 'verified-rss' | 'portal-only' | 'unavailable-rss'
  geoAvailability: string
  notes: string
}

type YouTubeFeedConfig = {
  id: string
  channelName: string
  channelId: string
  competitionTag: string
  region: 'international' | 'south-africa' | 'africa'
  geoNote: string
}

const VERIFIED_YOUTUBE_FEEDS: YouTubeFeedConfig[] = [
  {
    id: 'yt-fifa',
    channelName: 'FIFA',
    channelId: 'UCpcTrCXblq78GZrTUTLWeBw',
    competitionTag: 'FIFA Competitions',
    region: 'international',
    geoNote: 'Global official channel; individual clips may vary by territory.',
  },
  {
    id: 'yt-uefa',
    channelName: 'UEFA',
    channelId: 'UCyGa1YEx9ST66rYrJTGIKOw',
    competitionTag: 'UEFA Competitions',
    region: 'international',
    geoNote: 'Official UEFA highlights & features; territory rules apply.',
  },
  {
    id: 'yt-premier-league',
    channelName: 'Premier League',
    channelId: 'UCG5qGWdu8nIRZqJ_GgDwQ-w',
    competitionTag: 'Premier League',
    region: 'international',
    geoNote: 'Official Premier League YouTube clips and highlights.',
  },
  {
    id: 'yt-sabc-sport',
    channelName: 'SABC Sport',
    channelId: 'UC8yH-uI81UUtEMDsowQyx1g',
    competitionTag: 'South African Football',
    region: 'south-africa',
    geoNote: 'Official South African public broadcaster YouTube channel.',
  },
  {
    id: 'yt-sky-sports',
    channelName: 'Sky Sports Football',
    channelId: 'UCNAf1k0yIjyGu3k9BwAg3lg',
    competitionTag: 'UK & Europe',
    region: 'international',
    geoNote: 'Selected highlights may be restricted outside UK/Ireland.',
  },
]

export const OFFICIAL_BROADCASTERS: OfficialBroadcaster[] = [
  {
    id: 'sabc-plus',
    name: 'SABC+',
    url: 'https://www.sabcplus.com/',
    region: 'south-africa',
    accessType: 'Free-to-air (South Africa)',
    embedSupported: false,
    liveFeedStatus: 'portal-only',
    geoAvailability: 'South Africa (geo-restricted)',
    notes: 'DRM-protected official portal. Opens directly at SABC+; never bypassed or embedded.',
  },
  {
    id: 'uefa-tv',
    name: 'UEFA.tv',
    url: 'https://www.uefa.tv/',
    region: 'international',
    accessType: 'Free account / ad-supported',
    embedSupported: false,
    liveFeedStatus: 'portal-only',
    geoAvailability: 'Global (varies by competition rights)',
    notes: 'Official UEFA streaming hub for selected youth, futsal, highlights and replays. Login/DRM managed at UEFA.tv.',
  },
  {
    id: 'fifa-plus',
    name: 'FIFA+',
    url: 'https://www.plus.fifa.com/en/',
    region: 'international',
    accessType: 'Free account / ad-supported',
    embedSupported: false,
    liveFeedStatus: 'unavailable-rss',
    geoAvailability: 'Global (competition rights vary)',
    notes: 'Automated availability probe returned HTTP 503. Link-out only to official FIFA+ portal.',
  },
  {
    id: 'caf-tv',
    name: 'CAF Online / CAF TV',
    url: 'https://www.cafonline.com/',
    region: 'africa',
    accessType: 'Official YouTube',
    embedSupported: false,
    liveFeedStatus: 'unavailable-rss',
    geoAvailability: 'Africa & global (rights vary)',
    notes: 'Direct YouTube RSS feed ID was not verified (HTTP 404). Links to official CAF portal instead of guessing.',
  },
  {
    id: 'supersport',
    name: 'SuperSport',
    url: 'https://supersport.com/football',
    region: 'south-africa',
    accessType: 'Subscription / rights-holder',
    embedSupported: false,
    liveFeedStatus: 'unavailable-rss',
    geoAvailability: 'Sub-Saharan Africa (subscription required)',
    notes: 'Official rights-holder for PSL, Premier League, La Liga and UEFA in South Africa. Direct RSS/video embed unavailable.',
  },
  {
    id: 'premier-league-yt',
    name: 'Premier League (YouTube)',
    url: 'https://www.youtube.com/channel/UCG5qGWdu8nIRZqJ_GgDwQ-w',
    region: 'international',
    accessType: 'Official YouTube',
    embedSupported: true,
    liveFeedStatus: 'verified-rss',
    geoAvailability: 'Global (clip rights vary)',
    notes: 'Verified official YouTube Atom feed with privacy-enhanced click-to-play embed.',
  },
  {
    id: 'sabc-sport-yt',
    name: 'SABC Sport (YouTube)',
    url: 'https://www.youtube.com/channel/UC8yH-uI81UUtEMDsowQyx1g',
    region: 'south-africa',
    accessType: 'Official YouTube',
    embedSupported: true,
    liveFeedStatus: 'verified-rss',
    geoAvailability: 'South Africa & global',
    notes: 'Verified official YouTube Atom feed with click-to-play embed.',
  },
]

const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/
const CACHE_TTL_MS = 15 * 60 * 1000
const CACHE_PATH = path.join('/tmp', 'parliabet-watch-cache.json')

type WatchSnapshot = {
  generatedAt: string
  expiresAt: number
  dataMode: 'live' | 'cached' | 'unavailable'
  videos: OfficialVideoItem[]
  broadcasters: OfficialBroadcaster[]
  failedChannels: string[]
}

let memorySnapshot: WatchSnapshot | null = null
let inFlight: Promise<WatchSnapshot> | null = null

function extractTag(block: string, tag: string): string {
  const m = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'))
  return m ? m[1] : ''
}

function classifyVideoKind(title: string): OfficialVideoItem['kind'] {
  const lower = title.toLowerCase()
  if (/\b(full match|replay|classic match|entire match)\b/.test(lower)) return 'replay'
  if (/\b(highlight|goals|extended highlights|round-?up|all the goals)\b/.test(lower)) return 'highlight'
  return 'feature'
}

export function parseYouTubeAtom(xml: string, cfg: YouTubeFeedConfig): OfficialVideoItem[] {
  if (/<!DOCTYPE\b|<!ENTITY\b/i.test(xml)) {
    throw new Error('Rejected unsafe XML declaration')
  }
  const entries = xml.match(/<entry(?:\s[^>]*)?>[\s\S]*?<\/entry>/gi) ?? []
  const items: OfficialVideoItem[] = []

  for (const entry of entries.slice(0, 8)) {
    const rawVideoId = stripTags(decodeEntities(extractTag(entry, 'yt:videoId'))).trim()
    if (!VIDEO_ID_PATTERN.test(rawVideoId)) continue
    const title = stripTags(decodeEntities(extractTag(entry, 'title'))).trim()
    if (!title || title.length < 6) continue
    const rawDate = stripTags(decodeEntities(extractTag(entry, 'published'))).trim()
    const ms = Date.parse(rawDate)
    const publishedAt = Number.isFinite(ms) ? new Date(ms).toISOString() : null

    items.push({
      id: `yt-${rawVideoId}`,
      videoId: rawVideoId,
      title: title.slice(0, 180),
      channelName: cfg.channelName,
      channelId: cfg.channelId,
      competitionTag: cfg.competitionTag,
      region: cfg.region,
      url: `https://www.youtube.com/watch?v=${rawVideoId}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${rawVideoId}`,
      publishedAt,
      kind: classifyVideoKind(title),
      allowEmbed: true,
      geoNote: cfg.geoNote,
    })
  }

  return items
}

function readDisk(): WatchSnapshot | null {
  try {
    if (!existsSync(CACHE_PATH)) return null
    const parsed = JSON.parse(readFileSync(CACHE_PATH, 'utf-8')) as WatchSnapshot
    if (Array.isArray(parsed?.videos)) return parsed
    return null
  } catch {
    return null
  }
}

function writeDisk(snap: WatchSnapshot): void {
  try {
    writeFileSync(CACHE_PATH, JSON.stringify(snap), { encoding: 'utf-8', mode: 0o600 })
  } catch {
    // ignore
  }
}

async function fetchAllChannels(): Promise<WatchSnapshot> {
  const failedChannels: string[] = []
  const settled = await Promise.allSettled(
    VERIFIED_YOUTUBE_FEEDS.map(async (cfg) => {
      const url = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(cfg.channelId)}`
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; Parliabet/3.0)',
          Accept: 'application/atom+xml, application/xml, text/xml',
        },
        signal: AbortSignal.timeout(6000),
        cache: 'no-store',
      })
      if (!res.ok) throw new Error(`${cfg.channelName} HTTP ${res.status}`)
      return parseYouTubeAtom(await res.text(), cfg)
    }),
  )

  const videos: OfficialVideoItem[] = []
  settled.forEach((result, i) => {
    if (result.status === 'fulfilled') {
      videos.push(...result.value)
    } else {
      failedChannels.push(VERIFIED_YOUTUBE_FEEDS[i].channelName)
    }
  })

  videos.sort((a, b) => {
    const aMs = a.publishedAt ? Date.parse(a.publishedAt) : 0
    const bMs = b.publishedAt ? Date.parse(b.publishedAt) : 0
    return bMs - aMs
  })

  const now = Date.now()
  if (videos.length === 0) {
    const fallback = memorySnapshot ?? readDisk()
    if (fallback && fallback.videos.length > 0) {
      return { ...fallback, dataMode: 'cached', failedChannels }
    }
    return {
      generatedAt: new Date(now).toISOString(),
      expiresAt: now + 60_000,
      dataMode: 'unavailable',
      videos: [],
      broadcasters: OFFICIAL_BROADCASTERS,
      failedChannels,
    }
  }

  const snap: WatchSnapshot = {
    generatedAt: new Date(now).toISOString(),
    expiresAt: now + CACHE_TTL_MS,
    dataMode: 'live',
    videos: videos.slice(0, 36),
    broadcasters: OFFICIAL_BROADCASTERS,
    failedChannels,
  }
  memorySnapshot = snap
  writeDisk(snap)
  return snap
}

export async function getWatchCatalogue(): Promise<WatchSnapshot> {
  const now = Date.now()
  if (memorySnapshot && memorySnapshot.expiresAt > now) {
    return { ...memorySnapshot, dataMode: 'cached' }
  }
  if (!memorySnapshot) {
    const disk = readDisk()
    if (disk && disk.expiresAt > now) {
      memorySnapshot = disk
      return { ...disk, dataMode: 'cached' }
    }
  }
  if (!inFlight) {
    inFlight = fetchAllChannels().finally(() => {
      inFlight = null
    })
  }
  return inFlight
}
