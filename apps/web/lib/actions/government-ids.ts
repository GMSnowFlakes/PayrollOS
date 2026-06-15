'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const addGovernmentIdSchema = z.object({
  employeeId: z.string().uuid(),
  idType: z.string().min(1),
  idNumber: z.string().min(1),
  countryCode: z.string().min(2).max(2),
})

export async function addGovernmentId(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const data = addGovernmentIdSchema.parse(Object.fromEntries(formData))

  const employee = await prisma.employee.findFirst({
    where: { id: data.employeeId, companyId: session.user.companyId },
  })
  if (!employee) throw new Error('Employee not found')

  await prisma.governmentId.create({
    data: {
      employeeId: data.employeeId,
      idType: data.idType,
      idNumber: data.idNumber,
      countryCode: data.countryCode,
    },
  })

  revalidatePath(`/employees/${data.employeeId}/government-ids`)
}
