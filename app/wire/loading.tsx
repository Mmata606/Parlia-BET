import { SiteHeader } from '@/components/site-header'

export default function WireLoading() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1180px] px-3 pt-4 sm:px-6 lg:px-8 lg:pt-6">
        <div className="h-52 animate-pulse rounded-3xl bg-ink/10" />
        <div className="mt-4 h-20 animate-pulse rounded-3xl bg-card" />
        <div className="mt-4 space-y-3">
          <div className="h-28 animate-pulse rounded-3xl bg-card" />
          <div className="h-28 animate-pulse rounded-3xl bg-card" />
          <div className="h-28 animate-pulse rounded-3xl bg-card" />
        </div>
      </main>
    </>
  )
}
