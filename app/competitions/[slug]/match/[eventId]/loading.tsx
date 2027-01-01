import { SiteHeader } from '@/components/site-header'

export default function WorldMatchLoading() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1180px] px-4 pt-6 sm:px-6 lg:px-8">
        <div className="h-56 animate-pulse rounded-[28px] bg-ink/10" />
        <div className="mt-5 h-52 animate-pulse rounded-3xl bg-card" />
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="h-72 animate-pulse rounded-3xl bg-card" />
          <div className="h-72 animate-pulse rounded-3xl bg-card" />
        </div>
      </main>
    </>
  )
}
