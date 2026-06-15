'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const requestLeaveSchema = z.object({
  leaveTypeId: z.string().uuid(),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  reason: z.string().optional(),
})

export async function requestLeave(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const data = requestLeaveSchema.parse(Object.fromEntries(formData))

  // Get employee for this user
  const employee = await prisma.employee.findFirst({
    where: { userId: session.user.id, companyId: session.user.companyId },
  })
  if (!employee) throw new Error('Employee record not found for your account')

  // Validate leave type belongs to company
  const leaveType = await prisma.leaveType.findFirst({
    where: { id: data.leaveTypeId, companyId: session.user.companyId },
  })
  if (!leaveType) throw new Error('Invalid leave type')

  await prisma.leaveRequest.create({
    data: {
      employeeId: employee.id,
      leaveTypeId: data.leaveTypeId,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      reason: data.reason ?? null,
      status: 'PENDING',
    },
  })

  revalidatePath('/leave')
}

export async function approveLeaveRequest(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const requestId = formData.get('requestId') as string
  const action = formData.get('action') as 'approve' | 'reject'

  const request = await prisma.leaveRequest.findFirst({
    where: {
      id: requestId,
      employee: { companyId: session.user.companyId },
      status: 'PENDING',
    },
  })
  if (!request) throw new Error('Leave request not found or already actioned')

  await prisma.leaveRequest.update({
    where: { id: requestId },
    data: { status: action === 'approve' ? 'APPROVED' : 'REJECTED' },
  })

  revalidatePath(`/leave/${requestId}`)
  revalidatePath('/leave')
}

export async function createLeaveType(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const roles = ['SUPER_ADMIN', 'COMPANY_ADMIN']
  if (!roles.includes(session.user.role)) throw new Error('Forbidden')

  const name = formData.get('name') as string
  const paid = formData.get('paid') === 'true'
  const daysPerYear = parseInt(formData.get('daysPerYear') as string)

  await prisma.leaveType.create({
    data: {
      companyId: session.user.companyId,
      name,
      paid,
      accrualRules: { daysPerYear },
    },
  })

  revalidatePath('/leave/types')
}
