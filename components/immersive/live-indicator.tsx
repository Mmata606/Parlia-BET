import { cn } from '@/lib/utils'

export function LiveIndicator({
  label = 'Live',
  className,
}: {
  label?: string
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full bg-coral/15 px-2 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.1em] text-coral',
        className,
      )}
    >
      <span className="live-pulse-ring inline-block size-2 rounded-full bg-coral" aria-hidden="true" />
      <span>{label}</span>
    </span>
  )
}
