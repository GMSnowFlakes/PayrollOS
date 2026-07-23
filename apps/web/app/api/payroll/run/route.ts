import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const { runId } = await req.json()
    if (!runId) return NextResponse.json({ error: 'runId required' }, { status: 400 })

    // Desktop demo mode: background worker/Redis is not available.
    // Payroll processing must be triggered manually in demo mode.
    return NextResponse.json({
      queued: false,
      demo: true,
      message: 'Background worker is not available in desktop demo mode. Payroll preview is available inline.',
    })
  } catch (error) {
    console.error('Failed to process payroll request:', error)
    return NextResponse.json({ error: 'Failed to process request' }, { status: 500 })
  }
}
