import { SiteHeader } from '@/components/site-header'

export default function WeatherLoading() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1180px] px-3 pt-4 sm:px-6 lg:px-8 lg:pt-6">
        <div className="h-44 animate-pulse rounded-[28px] bg-ink/10" />
        <div className="mt-5 h-36 animate-pulse rounded-3xl bg-card" />
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="h-44 animate-pulse rounded-3xl bg-card" />
          <div className="h-44 animate-pulse rounded-3xl bg-card" />
          <div className="h-44 animate-pulse rounded-3xl bg-card" />
        </div>
      </main>
    </>
  )
}
