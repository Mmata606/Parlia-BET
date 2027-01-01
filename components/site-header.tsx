import { dateKeyInTimeZone, formatEyebrowDate, formatShortDate } from '@/lib/format'
import { SiteHeaderClient } from './site-header-client'

export function SiteHeader() {
  const todayKey = dateKeyInTimeZone()
  const dateLabel = formatEyebrowDate(todayKey)
  const compactDateLabel = formatShortDate(todayKey)

  return (
    <SiteHeaderClient
      dateLabel={dateLabel}
      compactDateLabel={compactDateLabel}
    />
  )
}
