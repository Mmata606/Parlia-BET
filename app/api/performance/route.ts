import { NextResponse } from 'next/server'
import { getLedger } from '@/lib/ledger'

export const revalidate = 120

export async function GET() {
  const ledger = await getLedger()
  return NextResponse.json(
    {
      generatedAt: ledger.generatedAt,
      openCount: ledger.open.length,
      settledCount: ledger.settled.length,
      summary: ledger.summary,
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300',
      },
    },
  )
}
