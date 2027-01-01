import {
  getPniNewsForMatch,
  getPniSnapshot,
} from './pni/engine'
import type { PniArticle } from './pni/types'
import type { InsiderItem, TeamNewsItem } from './types'

const WIRE_LIMIT = 18

function toInsiderItem(article: PniArticle): InsiderItem {
  return {
    id: article.id,
    title: article.title,
    source: article.publisher,
    url: article.url,
    publishedAt: article.publishedAt,
    timeLabel: article.timeLabel,
    tag: article.tag,
    score: article.relevanceScore,
    coverage: article.coverage,
    category: article.category,
    categoryLabel: article.categoryLabel,
    verificationStatus: article.verificationStatus,
    independentSourceCount: article.independentSourceCount,
    isSyndicatedCopy: article.isSyndicatedCopy,
    excerpt: article.excerpt,
    teams: article.teams.map((t) => ({ id: t.id, name: t.name })),
    region: article.region,
    cached: article.cached,
    stale: article.stale,
  }
}

/**
 * Preserves the legacy getInsiderWire() API used across Home, Matchweek,
 * and components, now backed by the multi-source ParliaBet News Intelligence
 * (PNI) engine with 5-minute shared caching, deduplication, and zero invented news.
 */
export async function getInsiderWire(): Promise<InsiderItem[]> {
  try {
    const snapshot = await getPniSnapshot()
    return snapshot.articles.slice(0, WIRE_LIMIT).map(toInsiderItem)
  } catch (error) {
    console.log('[pni] Insider wire unavailable:', error)
    return []
  }
}

/**
 * Preserves getTeamNews(homeName, awayName) using canonical entity matching
 * from PNI so similarly named clubs are never conflated.
 */
export async function getTeamNews(
  homeName: string,
  awayName: string,
  leagueSlug?: string,
): Promise<TeamNewsItem[]> {
  try {
    const articles = await getPniNewsForMatch(homeName, awayName, leagueSlug, 6)
    return articles.map(toInsiderItem)
  } catch (error) {
    console.log('[pni] Match news unavailable:', homeName, awayName, error)
    return []
  }
}
