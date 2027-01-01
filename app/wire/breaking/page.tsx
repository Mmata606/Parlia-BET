import type { Metadata } from 'next'
import { WirePageShell } from '@/components/pni/wire-page-shell'

export const revalidate = 120

export const metadata: Metadata = {
  title: 'Breaking News — Insider Wire',
  description: 'Latest breaking and trending football stories from verified publishers.',
}

export default async function WireBreakingPage() {
  return (
    <WirePageShell
      viewMode="breaking"
      eyebrow="Insider Wire · Breaking"
      title="Breaking & trending stories."
      description="Time-sensitive confirmed updates, managerial news and multi-outlet stories across world and South African football."
    />
  )
}
