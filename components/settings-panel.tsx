'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Bell, Palette, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react'
import { LEAGUES } from '@/lib/leagues'
import { useAppSettings } from '@/lib/settings'
import { cn } from '@/lib/utils'

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string
  description: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-bold text-ink">{label}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          checked
            ? 'border-ink bg-ink'
            : 'border-ink/20 bg-secondary',
        )}
      >
        <span
          className={cn(
            'inline-block size-5 rounded-full transition-transform',
            checked
              ? 'translate-x-6 bg-lime'
              : 'translate-x-1 bg-card border border-ink/20',
          )}
        />
      </button>
    </div>
  )
}

export function SettingsPanel() {
  const router = useRouter()
  const { settings, updateSettings, resetSettings } = useAppSettings()
  const [statusMessage, setStatusMessage] = useState('')
  const [isRefreshing, startRefresh] = useTransition()
  const [versionTaps, setVersionTaps] = useState(0)

  const handleVersionTap = () => {
    const next = versionTaps + 1
    if (next >= 7) {
      setVersionTaps(0)
      router.push('/dev')
      return
    }
    setVersionTaps(next)
  }

  const handleClearCache = () => {
    resetSettings()
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.clear()
      } catch {
        // Ignore
      }
    }
    setStatusMessage('Local preferences cleared and reset to defaults.')
    startRefresh(() => {
      router.refresh()
    })
  }

  const handleRefreshData = () => {
    setStatusMessage('Refreshing latest matchday data…')
    startRefresh(() => {
      router.refresh()
      window.setTimeout(() => {
        setStatusMessage('Data refresh requested.')
      }, 350)
    })
  }

  return (
    <div className="space-y-5">
      <section
        id="appearance"
        className="scroll-mt-28 rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6"
      >
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-ink text-lime">
            <Palette aria-hidden="true" className="size-4" />
          </span>
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-[-0.03em] text-ink">
              Appearance &amp; display
            </h2>
            <p className="text-xs text-muted-foreground">
              Keeps the signature lime, ink and paper palette.
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-5 border-t border-ink/10 pt-5">
          <div>
            <p className="text-sm font-bold text-ink">Header style</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Switch between a light paper top bar or a dark ink top bar over the light body.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:max-w-sm">
              {(['light', 'dark'] as const).map((mode) => {
                const active = settings.headerTheme === mode
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateSettings({ headerTheme: mode })}
                    className={cn(
                      'h-11 rounded-xl border text-xs font-bold capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      active
                        ? 'border-ink bg-ink text-lime'
                        : 'border-ink/15 bg-card text-ink hover:bg-secondary',
                    )}
                  >
                    {mode === 'dark' ? 'Dark header' : 'Light header'}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <p className="text-sm font-bold text-ink">Visual experience mode</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Tune glass effects, card tilt and motion for your device and connection speed.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {([
                {
                  key: 'immersive' as const,
                  label: 'Immersive',
                  hint: 'Full glass, 3D tilt & animated effects',
                },
                {
                  key: 'balanced' as const,
                  label: 'Balanced',
                  hint: 'Smooth glass & subtle motion',
                },
                {
                  key: 'performance' as const,
                  label: 'Performance',
                  hint: 'Minimal blur & motion for low-end devices',
                },
              ]).map((opt) => {
                const active = settings.visualMode === opt.key
                return (
                  <button
                    key={opt.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateSettings({ visualMode: opt.key })}
                    className={cn(
                      'flex flex-col items-start rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      active
                        ? 'border-ink bg-ink text-lime'
                        : 'border-ink/15 bg-card text-ink hover:bg-secondary',
                    )}
                  >
                    <span className="text-xs font-extrabold">{opt.label}</span>
                    <span
                      className={cn(
                        'mt-0.5 text-[10px] leading-snug',
                        active ? 'text-paper/75' : 'text-muted-foreground',
                      )}
                    >
                      {opt.hint}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="border-t border-ink/10 pt-2">
            <ToggleRow
              label="Low-data mode"
              description="Pauses carousel auto-advance and skips optional video thumbnails to save mobile data."
              checked={settings.lowDataMode}
              onChange={(next) => updateSettings({ lowDataMode: next })}
            />
          </div>

          <div>
            <label
              htmlFor="setting-default-league"
              className="block text-sm font-bold text-ink"
            >
              Default league on The Card
            </label>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Automatically pre-selected when available on the active matchday.
            </p>
            <select
              id="setting-default-league"
              value={settings.defaultLeague}
              onChange={(e) => updateSettings({ defaultLeague: e.target.value })}
              className="mt-2.5 h-11 w-full rounded-xl border border-ink/15 bg-card px-3.5 text-sm font-semibold text-ink focus:border-ink/40 focus:outline-none focus:ring-2 focus:ring-ring/35 sm:max-w-sm"
            >
              <option value="all">All competitions</option>
              {LEAGUES.map((league) => (
                <option key={league.slug} value={league.slug}>
                  {league.shortName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="text-sm font-bold text-ink">Default market view</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Choose which pick chip leads first on each fixture row.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:max-w-sm">
              {[
                { key: 'banker' as const, label: 'Banker first' },
                { key: 'plus1' as const, label: 'Plus 1 first' },
              ].map((opt) => {
                const active = settings.defaultMarketView === opt.key
                return (
                  <button
                    key={opt.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateSettings({ defaultMarketView: opt.key })}
                    className={cn(
                      'h-11 rounded-xl border text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      active
                        ? 'border-ink bg-ink text-lime'
                        : 'border-ink/15 bg-card text-ink hover:bg-secondary',
                    )}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <p className="text-sm font-bold text-ink">Odds format</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Applies to fair odds across The Card, Plus 1 and My Bets.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:max-w-sm">
              {[
                { key: 'decimal' as const, label: 'Decimal (2.15)' },
                { key: 'fractional' as const, label: 'Fractional (23/20)' },
              ].map((opt) => {
                const active = settings.oddsFormat === opt.key
                return (
                  <button
                    key={opt.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateSettings({ oddsFormat: opt.key })}
                    className={cn(
                      'h-11 rounded-xl border text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      active
                        ? 'border-ink bg-ink text-lime'
                        : 'border-ink/15 bg-card text-ink hover:bg-secondary',
                    )}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      <section
        id="notifications"
        className="scroll-mt-28 rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6"
      >
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-ink text-lime">
            <Bell aria-hidden="true" className="size-4" />
          </span>
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-[-0.03em] text-ink">
              Notifications
            </h2>
            <p className="text-xs text-muted-foreground">
              Alert preferences saved on this device.
            </p>
          </div>
        </div>

        <div className="mt-4 divide-y divide-ink/10 border-t border-ink/10">
          <ToggleRow
            label="New card ready"
            description="Flag when a fresh matchday window is priced and published."
            checked={settings.notifyNewCard}
            onChange={(next) => updateSettings({ notifyNewCard: next })}
          />
          <ToggleRow
            label="Banker above 70%"
            description="Highlight fixtures where the straight-result Banker crosses 70%."
            checked={settings.notifyBanker70}
            onChange={(next) => updateSettings({ notifyBanker70: next })}
          />
        </div>
      </section>

      <section
        id="responsible"
        className="scroll-mt-28 rounded-3xl border border-ink/10 bg-card p-5 paper-shadow sm:p-6"
      >
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-ink text-lime">
            <ShieldCheck aria-hidden="true" className="size-4" />
          </span>
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-[-0.03em] text-ink">
              Responsible Play &amp; Data
            </h2>
            <p className="text-xs text-muted-foreground">
              18+ only · zero wagering · transparent limits.
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-3 border-t border-ink/10 pt-4 text-sm leading-relaxed text-muted-foreground">
          <p>
            Parliabet publishes football probabilities and historical tracking —
            not financial advice, guarantees, or real-money betting accounts. Set
            personal limits before using any licensed operator and never stake
            more than you can afford to lose.
          </p>
          <p>
            All settings on this page are saved strictly in your browser&apos;s
            local storage. Clearing cache resets your preferences and triggers a
            fresh data read.
          </p>
        </div>

        <div className="mt-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleRefreshData}
            disabled={isRefreshing}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-xs font-bold text-lime disabled:opacity-70"
          >
            <RefreshCw className={cn('size-3.5', isRefreshing && 'animate-spin')} />
            Refresh data
          </button>
          <button
            type="button"
            onClick={handleClearCache}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-ink/15 bg-card px-5 text-xs font-bold text-ink hover:bg-secondary"
          >
            <Trash2 className="size-3.5" />
            Clear cache &amp; reset
          </button>
        </div>

        {statusMessage ? (
          <p role="status" className="mt-3 font-mono text-[11px] text-moss">
            {statusMessage}
          </p>
        ) : null}
      </section>

      <div className="pt-2 text-center">
        <button
          type="button"
          onClick={handleVersionTap}
          className="cursor-default select-none font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground/70 transition-colors hover:text-muted-foreground"
        >
          Parliabet v2.0.0
          {versionTaps >= 4 && versionTaps < 7
            ? ` · ${7 - versionTaps}`
            : ''}
        </button>
      </div>
    </div>
  )
}
