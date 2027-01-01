'use client'

import { Bookmark } from 'lucide-react'
import { useSavedMatches } from '@/lib/saved-matches'
import { cn } from '@/lib/utils'

export function SaveMatchButton({
  id,
  homeName,
  awayName,
  leagueShortName,
  date,
}: {
  id: string
  homeName: string
  awayName: string
  leagueShortName: string
  date: string
}) {
  const { isSaved, toggleSave } = useSavedMatches()
  const saved = isSaved(id)

  return (
    <button
      type="button"
      onClick={() => toggleSave({ id, homeName, awayName, leagueShortName, date })}
      aria-pressed={saved}
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime',
        saved
          ? 'border-lime bg-lime text-ink'
          : 'border-paper/20 bg-paper/10 text-paper hover:border-lime/50 hover:text-lime',
      )}
    >
      <Bookmark aria-hidden="true" className={cn('size-3.5', saved ? 'fill-ink' : '')} />
      {saved ? 'Saved' : 'Save match'}
    </button>
  )
}
