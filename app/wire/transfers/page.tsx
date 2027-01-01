import type { Metadata } from 'next'
import { WirePageShell } from '@/components/pni/wire-page-shell'

export const revalidate = 120

export const metadata: Metadata = {
  title: 'Transfer Centre — Insider Wire',
  description: 'Confirmed signings, club deals and clearly labelled transfer rumours.',
}

export default async function WireTransfersPage() {
  return (
    <WirePageShell
      viewMode="transfers"
      eyebrow="Insider Wire · Transfer Centre"
      title="Confirmed deals & market rumours."
      description="Confirmed signings are strictly separated from transfer rumours and unverified links. Every story links directly to its source."
    />
  )
}
