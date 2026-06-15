import { NextRequest, NextResponse } from 'next/server'
import { payrollQueue } from '@payrollos/worker'

export async function POST(req: NextRequest) {
  try {
    const { runId } = await req.json()
    if (!runId) return NextResponse.json({ error: 'runId required' }, { status: 400 })

    await payrollQueue.add('process-payroll', { runId }, {
      jobId: `payroll-run-${runId}`,
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
    })

    return NextResponse.json({ queued: true })
  } catch (error) {
    console.error('Failed to enqueue payroll job:', error)
    return NextResponse.json({ error: 'Failed to enqueue' }, { status: 500 })
  }
}
