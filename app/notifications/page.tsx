'use client'

import Link from 'next/link'
import { Bell, Settings } from 'lucide-react'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { useAppSettings } from '@/lib/settings'

export default function NotificationsPage() {
  const { settings, updateSettings } = useAppSettings()

  return (
    <div className="obsidian-canvas min-h-screen text-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[840px] space-y-5 px-4 pt-5 sm:px-6 lg:px-8 lg:pt-6">
        <section className="glass-obsidian rounded-3xl p-5 sm:p-7">
          <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-lime">
            <Bell aria-hidden="true" className="size-3.5" />
            Notifications &amp; Alerts
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.04em]">
            Matchday alert preferences
          </h1>
          <p className="mt-1.5 text-sm text-paper/65">
            Preferences are stored locally on your browser. No email or push token is collected.
          </p>

          <div className="mt-5 space-y-3">
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-paper/12 bg-black/25 p-4">
              <div>
                <p className="text-sm font-bold text-paper">New daily card alert</p>
                <p className="text-xs text-paper/60">Highlight when fresh fixtures are available on today&apos;s slate.</p>
              </div>
              <input
                type="checkbox"
                checked={settings.notifyNewCard}
                onChange={(e) => updateSettings({ notifyNewCard: e.target.checked })}
                className="size-5 accent-[#c9f24f]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-paper/12 bg-black/25 p-4">
              <div>
                <p className="text-sm font-bold text-paper">High-confidence banker alerts (&ge; 70%)</p>
                <p className="text-xs text-paper/60">Surface fixtures where the straight 1X2 model probability exceeds 70%.</p>
              </div>
              <input
                type="checkbox"
                checked={settings.notifyBanker70}
                onChange={(e) => updateSettings({ notifyBanker70: e.target.checked })}
                className="size-5 accent-[#c9f24f]"
              />
            </label>
          </div>

          <div className="mt-5">
            <Link
              href="/settings"
              prefetch={false}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-lime px-4 text-xs font-extrabold text-ink"
            >
              <Settings aria-hidden="true" className="size-3.5" />
              All settings
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
