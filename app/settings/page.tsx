import type { Metadata } from 'next'
import { BrandFeatureBadge } from '@/components/immersive/brand-badge'
import { SettingsPanel } from '@/components/settings-panel'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

export const metadata: Metadata = {
  title: 'Settings',
  description:
    'Customize Parliabet header appearance, default league, market order, odds format, notification preferences and local cache.',
}

export default function SettingsPage() {
  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1040px] px-4 pt-4 pb-10 sm:px-6 lg:px-8 lg:pt-5">
        <div className="space-y-5">
          <section className="glass-lime-halo rounded-[28px] p-6 text-paper sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
                Settings
              </p>
              <BrandFeatureBadge feature="intelligence" tone="lime" />
            </div>
            <h1 className="mt-3 font-display text-3xl font-extrabold leading-[0.96] tracking-[-0.04em] sm:text-4xl">
              Make the desk yours.
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-paper/70">
              Preferences stay locally on this device — no account or sign-in required.
            </p>
          </section>

          <div className="text-ink">
            <SettingsPanel />
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
