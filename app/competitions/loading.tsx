import { SiteHeader } from '@/components/site-header'

export default function CompetitionsLoading() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1180px] px-4 pt-6 sm:px-6 lg:px-8">
        <div className="h-56 animate-pulse rounded-[28px] bg-ink/10" />
        <div className="mt-5 h-24 animate-pulse rounded-3xl bg-card" />
        <div className="mt-5 space-y-4">
          <div className="h-44 animate-pulse rounded-3xl bg-card" />
          <div className="h-44 animate-pulse rounded-3xl bg-card" />
        </div>
      </main>
    </>
  )
}
