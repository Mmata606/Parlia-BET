import { execFile } from 'node:child_process'
import path from 'node:path'
import { promisify } from 'node:util'
import { NextResponse } from 'next/server'
import { verifyDevToken } from '@/lib/dev/auth'

export const dynamic = 'force-dynamic'

const execFileAsync = promisify(execFile)

export async function POST(request: Request) {
  if (!verifyDevToken(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const scriptPath = path.join(process.cwd(), 'scripts', 'verify-salt-runtime.py')
  try {
    const { stdout } = await execFileAsync('python3', [scriptPath], {
      timeout: 15_000,
      maxBuffer: 1024 * 1024,
    })
    const parsed = JSON.parse(stdout) as Record<string, unknown>
    return NextResponse.json(parsed, {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `SALT verification failed: ${error.message.slice(0, 200)}`
            : 'SALT verification failed.',
      },
      { status: 500 },
    )
  }
}
