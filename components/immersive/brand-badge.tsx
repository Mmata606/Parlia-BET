import {
  Activity,
  BarChart3,
  CloudSun,
  Compass,
  Radio,
  Sparkles,
  Target,
  Tv,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'

export type ParliaBetFeature =
  | 'live'
  | 'match-centre'
  | 'insider-wire'
  | 'predictions'
  | 'statistics'
  | 'watch'
  | 'weather'
  | 'intelligence'

const FEATURE_META: Record<
  ParliaBetFeature,
  { label: string; icon: LucideIcon; accent: string }
> = {
  live: { label: 'ParliaBet Live', icon: Activity, accent: 'text-coral' },
  'match-centre': { label: 'ParliaBet Match Centre', icon: Compass, accent: 'text-lime' },
  'insider-wire': { label: 'ParliaBet Insider Wire', icon: Radio, accent: 'text-lime' },
  predictions: { label: 'ParliaBet Predictions', icon: Target, accent: 'text-lime' },
  statistics: { label: 'ParliaBet Statistics', icon: BarChart3, accent: 'text-lime' },
  watch: { label: 'ParliaBet Watch', icon: Tv, accent: 'text-lime' },
  weather: { label: 'ParliaBet Weather', icon: CloudSun, accent: 'text-lime' },
  intelligence: { label: 'ParliaBet Intelligence', icon: Sparkles, accent: 'text-lime' },
}

export function BrandFeatureBadge({
  feature,
  tone = 'dark',
  className,
}: {
  feature: ParliaBetFeature
  tone?: 'dark' | 'light' | 'lime'
  className?: string
}) {
  const meta = FEATURE_META[feature]
  const Icon = meta.icon

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.14em]',
        tone === 'dark' && 'border border-paper/15 bg-ink text-paper',
        tone === 'light' && 'glass-floating-pill text-ink',
        tone === 'lime' && 'bg-ink text-lime',
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          'size-3 shrink-0',
          tone === 'light' ? 'text-moss' : meta.accent,
        )}
      />
      <span>{meta.label}</span>
    </span>
  )
}
