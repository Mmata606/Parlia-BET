import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { MatchAnalysisView } from '@/components/world/match-analysis-view'
import { getWorldMatchAnalysis } from '@/lib/world/analysis'
import { getWorldCompetition } from '@/lib/world/directory'

export const revalidate = 180

type MatchAnalysisPageProps = {
  params: Promise<{ slug: string; eventId: string }>
}

export async function generateMetadata({
  params,
}: MatchAnalysisPageProps): Promise<Metadata> {
  const { slug, eventId } = await params
  const comp = getWorldCompetition(decodeURIComponent(slug))
  if (!comp) return { title: 'Match analysis not found' }
  return {
    title: `${comp.shortName} match analysis (${eventId})`,
    description: `Verified recent form, head-to-head history, home/away splits, BTTS, over/under, clean sheets and statistical probability estimates.`,
  }
}

export default async function WorldMatchAnalysisPage({
  params,
}: MatchAnalysisPageProps) {
  const { slug, eventId } = await params
  const compSlug = decodeURIComponent(slug)
  const cleanEventId = decodeURIComponent(eventId)
  if (!/^[a-z0-9._-]+$/.test(compSlug) || !/^\d+$/.test(cleanEventId)) {
    notFound()
  }

  const analysis = await getWorldMatchAnalysis(compSlug, cleanEventId)
  if (!analysis) notFound()

  return (
    <>
      <SiteHeader />
      <main>
        <div className="mx-auto max-w-[1180px] px-4 pt-5 sm:px-6 lg:px-8 lg:pt-7">
          <MatchAnalysisView analysis={analysis} />
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
