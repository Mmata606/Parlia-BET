import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getPniSnapshot } from '@/lib/pni/engine'
import { WireExperience, type WireViewMode } from './wire-experience'

export async function WirePageShell({
  viewMode,
  eyebrow,
  title,
  description,
}: {
  viewMode: WireViewMode
  eyebrow: string
  title: string
  description: string
}) {
  const snapshot = await getPniSnapshot()

  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1440px] px-4 pt-4 sm:px-6 lg:px-8 lg:pt-5">
        <div className="text-ink">
          <WireExperience
            articles={snapshot.articles}
            generatedAt={snapshot.generatedAt}
            dataMode={snapshot.dataMode}
            staleNote={snapshot.staleNote}
            viewMode={viewMode}
            eyebrow={eyebrow}
            title={title}
            description={description}
          />
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
