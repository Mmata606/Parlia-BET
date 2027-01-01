import { SiteHeader } from '@/components/site-header'

export default function CompetitionDetailLoading() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1180px] px-4 pt-6 sm:px-6 lg:px-8">
        <div className="h-44 animate-pulse rounded-[28px] bg-ink/10" />
        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="h-80 animate-pulse rounded-3xl bg-card lg:col-span-7" />
          <div className="h-80 animate-pulse rounded-3xl bg-card lg:col-span-5" />
        </div>
      </main>
    </>
  )
}
