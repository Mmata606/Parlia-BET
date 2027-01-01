import type { Metadata } from 'next'
import { WirePageShell } from '@/components/pni/wire-page-shell'

export const revalidate = 120

export const metadata: Metadata = {
  title: 'International Football — Insider Wire',
  description: 'European leagues, UEFA competitions, FIFA announcements and global football news.',
}

export default async function WireInternationalPage() {
  return (
    <WirePageShell
      viewMode="international"
      eyebrow="Insider Wire · International"
      title="International football."
      description="Premier League, La Liga, Serie A, Bundesliga, Ligue 1, UEFA and FIFA news gathered from verified publishers."
    />
  )
}
