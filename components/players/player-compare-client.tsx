'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowLeft, GitCompareArrows } from 'lucide-react'
import type { PlayerSummary } from '@/lib/players/types'
import { PlayerAvatar } from './player-avatar'

export function PlayerCompareClient({ players }: { players: PlayerSummary[] }) {
  const [leftId, setLeftId] = useState(players[0]?.id ?? '')
  const [rightId, setRightId] = useState(players[1]?.id ?? players[0]?.id ?? '')

  const left = useMemo(() => players.find((p) => p.id === leftId) ?? players[0], [players, leftId])
  const right = useMemo(() => players.find((p) => p.id === rightId) ?? players[1] ?? players[0], [players, rightId])

  const chartData = useMemo(() => {
    if (!left || !right) return []
    return [
      {
        metric: 'Age',
        [left.shortName]: left.age ?? 0,
        [right.shortName]: right.age ?? 0,
      },
      {
        metric: 'Height (cm)',
        [left.shortName]: left.heightCm ?? 0,
        [right.shortName]: right.heightCm ?? 0,
      },
      {
        metric: 'Jersey #',
        [left.shortName]: Number(left.jersey) || 0,
        [right.shortName]: Number(right.jersey) || 0,
      },
    ]
  }, [left, right])

  if (!left || !right) {
    return (
      <div className="glass-obsidian rounded-3xl p-8 text-center text-sm text-paper/70">
        No player profiles available to compare right now.
      </div>
    )
  }

  const rows: Array<{ label: string; a: string; b: string }> = [
    { label: 'Club', a: left.clubName, b: right.clubName },
    { label: 'Competition', a: left.leagueName, b: right.leagueName },
    { label: 'Position', a: left.positionName, b: right.positionName },
    { label: 'Nationality', a: left.nationality || 'Unavailable', b: right.nationality || 'Unavailable' },
    { label: 'Age', a: left.age ? `${left.age}` : 'Unavailable', b: right.age ? `${right.age}` : 'Unavailable' },
    { label: 'Height', a: left.heightCm ? `${left.heightCm} cm` : 'Unavailable', b: right.heightCm ? `${right.heightCm} cm` : 'Unavailable' },
    { label: 'Preferred foot', a: left.preferredFoot || 'Unavailable', b: right.preferredFoot || 'Unavailable' },
    { label: 'Jersey number', a: left.jersey ? `#${left.jersey}` : 'Unavailable', b: right.jersey ? `#${right.jersey}` : 'Unavailable' },
    {
      label: 'Photo verification',
      a: left.image.verified ? `Verified (${left.image.source})` : 'Neutral fallback',
      b: right.image.verified ? `Verified (${right.image.source})` : 'Neutral fallback',
    },
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/players"
          prefetch={false}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-paper/15 bg-paper/[0.06] px-3.5 text-xs font-bold text-paper hover:border-lime/50 hover:text-lime"
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" />
          Back to players
        </Link>
      </div>

      <section className="glass-lime-halo rounded-[28px] p-5 text-paper sm:p-7">
        <div className="flex items-center gap-2.5 text-lime">
          <GitCompareArrows aria-hidden="true" className="size-5" />
          <span className="font-mono text-[10px] uppercase tracking-[0.16em]">
            Head-to-Head Profile Comparison
          </span>
        </div>
        <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
          Compare two players.
        </h1>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {[
            { label: 'Player A', value: leftId, setValue: setLeftId, player: left },
            { label: 'Player B', value: rightId, setValue: setRightId, player: right },
          ].map((slot) => (
            <div
              key={slot.label}
              className="rounded-2xl border border-paper/12 bg-black/25 p-4"
            >
              <label className="block font-mono text-[9.5px] uppercase tracking-[0.14em] text-paper/55">
                {slot.label}
              </label>
              <select
                value={slot.value}
                onChange={(e) => slot.setValue(e.target.value)}
                className="mt-2 h-10 w-full rounded-xl border border-paper/15 bg-[#0e1812] px-3 text-sm font-semibold text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
              >
                {players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.clubName})
                  </option>
                ))}
              </select>

              <div className="mt-4 flex items-center gap-3.5">
                <PlayerAvatar name={slot.player.name} image={slot.player.image} size="xl" shape="rounded" />
                <div className="min-w-0">
                  <Link
                    href={`/players/${slot.player.id}`}
                    prefetch={false}
                    className="truncate font-display text-lg font-extrabold text-paper hover:text-lime"
                  >
                    {slot.player.name}
                  </Link>
                  <p className="text-xs text-paper/65">
                    {slot.player.clubName} · {slot.player.positionName}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-lime">
                    {slot.player.nationality} {slot.player.jersey ? `· #${slot.player.jersey}` : ''}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="glass-obsidian-card rounded-3xl p-5 text-paper sm:p-6">
        <h2 className="font-display text-xl font-extrabold tracking-[-0.03em]">
          Side-by-side attributes
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[460px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-paper/15 text-xs text-paper/55">
                <th className="py-2.5 text-left font-medium">Attribute</th>
                <th className="py-2.5 text-left font-semibold text-lime">{left.name}</th>
                <th className="py-2.5 text-left font-semibold text-paper">{right.name}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-paper/10">
              {rows.map((row) => (
                <tr key={row.label}>
                  <td className="py-2.5 pr-4 text-xs text-paper/60">{row.label}</td>
                  <td className="py-2.5 pr-4 font-semibold text-paper tabular-nums">{row.a}</td>
                  <td className="py-2.5 font-semibold text-paper/90 tabular-nums">{row.b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs text-paper/55">
          Note: Match-by-match advanced per-90 event metrics (xG/90, progressive passes) require a paid event feed and are intentionally left blank rather than fabricated.
        </p>
      </section>

      <section className="glass-obsidian-card rounded-3xl p-5 text-paper sm:p-6">
        <h2 className="font-display text-xl font-extrabold tracking-[-0.03em]">
          Verified numeric comparison
        </h2>
        <div className="mt-4 h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(243,245,235,0.1)" />
              <XAxis dataKey="metric" stroke="rgba(243,245,235,0.65)" fontSize={12} />
              <YAxis stroke="rgba(243,245,235,0.65)" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0e1812',
                  border: '1px solid rgba(243,245,235,0.16)',
                  borderRadius: '12px',
                  color: '#f3f5eb',
                }}
              />
              <Bar dataKey={left.shortName} fill="#c9f24f" radius={[6, 6, 0, 0]} />
              <Bar dataKey={right.shortName} fill="#6ea886" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  )
}
