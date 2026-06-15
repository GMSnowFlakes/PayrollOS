'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'

const initiateRunSchema = z.object({
  startDate: z.string().min(1, 'Start date required'),
  endDate: z.string().min(1, 'End date required'),
  frequency: z.enum(['WEEKLY', 'BI_WEEKLY', 'SEMI_MONTHLY', 'MONTHLY']),
})

export async function initiatePayrollRun(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const roles = ['SUPER_ADMIN', 'COMPANY_ADMIN', 'PAYROLL_MANAGER']
  if (!roles.includes(session.user.role)) throw new Error('Forbidden')

  const data = initiateRunSchema.parse(Object.fromEntries(formData))

  const run = await prisma.$transaction(async (tx) => {
    // Create or find payroll period
    const period = await tx.payrollPeriod.create({
      data: {
        companyId: session.user.companyId,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        frequency: data.frequency,
        status: 'LOCKED',
      },
    })

    // Create payroll run
    const payrollRun = await tx.payrollRun.create({
      data: {
        payrollPeriodId: period.id,
        status: 'PENDING',
        initiatedById: session.user.id,
      },
    })

    return payrollRun
  })

  // Enqueue BullMQ job via API route
  await fetch(`${process.env.NEXTAUTH_URL}/api/payroll/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ runId: run.id }),
  })

  revalidatePath('/payroll')
  redirect(`/payroll/${run.id}`)
}

export async function approvePayrollRun(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const runId = formData.get('runId') as string
  if (!runId) throw new Error('Run ID required')

  const run = await prisma.payrollRun.findFirst({
    where: {
      id: runId,
      payrollPeriod: { companyId: session.user.companyId },
      status: { in: ['PREVIEW', 'AWAITING_APPROVAL'] },
    },
  })
  if (!run) throw new Error('Run not found or not in approvable state')

  await prisma.payrollRun.update({
    where: { id: runId },
    data: {
      status: 'APPROVED',
      approvedById: session.user.id,
    },
  })

  // Trigger finalization via API
  await fetch(`${process.env.NEXTAUTH_URL}/api/payroll/finalize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ runId }),
  })

  revalidatePath(`/payroll/${runId}`)
  redirect(`/payroll/${runId}`)
}
