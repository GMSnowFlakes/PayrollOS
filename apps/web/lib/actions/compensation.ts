'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const addCompensationSchema = z.object({
  employeeId: z.string().uuid(),
  effectiveDate: z.string().min(1),
  baseSalary: z.string().min(1),
  currency: z.string().min(1),
  payFrequency: z.enum(['WEEKLY', 'BI_WEEKLY', 'SEMI_MONTHLY', 'MONTHLY']),
})

export async function addCompensation(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const data = addCompensationSchema.parse(Object.fromEntries(formData))

  // Verify employee belongs to company
  const employee = await prisma.employee.findFirst({
    where: { id: data.employeeId, companyId: session.user.companyId },
  })
  if (!employee) throw new Error('Employee not found')

  await prisma.compensationHistory.create({
    data: {
      employeeId: data.employeeId,
      effectiveDate: new Date(data.effectiveDate),
      baseSalary: parseFloat(data.baseSalary),
      currency: data.currency,
      payFrequency: data.payFrequency,
    },
  })

  revalidatePath(`/employees/${data.employeeId}/compensation`)
}
