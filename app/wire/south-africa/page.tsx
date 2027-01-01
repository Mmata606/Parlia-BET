import type { Metadata } from 'next'
import { WirePageShell } from '@/components/pni/wire-page-shell'

export const revalidate = 120

export const metadata: Metadata = {
  title: 'South African Football — Insider Wire',
  description: 'PSL, Betway Premiership, Bafana Bafana, CAF and South African club news.',
}

export default async function WireSouthAfricaPage() {
  return (
    <WirePageShell
      viewMode="south-africa"
      eyebrow="Insider Wire · South Africa & Africa"
      title="South African football."
      description="Local and continental reporting from iDiski Times, FARPost, SABC Sport, SAFA, Soccer Laduma, Kick Off, SuperSport, PSL and CAF."
    />
  )
}
