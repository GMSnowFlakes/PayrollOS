'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const addBankAccountSchema = z.object({
  employeeId: z.string().uuid(),
  bankName: z.string().min(1),
  accountNumber: z.string().min(1),
  accountName: z.string().min(1),
  isPrimary: z.string().optional(),
})

export async function addBankAccount(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const data = addBankAccountSchema.parse(Object.fromEntries(formData))

  const employee = await prisma.employee.findFirst({
    where: { id: data.employeeId, companyId: session.user.companyId },
  })
  if (!employee) throw new Error('Employee not found')

  const isPrimary = data.isPrimary === 'true'

  if (isPrimary) {
    // Unset other primary accounts
    await prisma.bankAccount.updateMany({
      where: { employeeId: data.employeeId },
      data: { isPrimary: false },
    })
  }

  await prisma.bankAccount.create({
    data: {
      employeeId: data.employeeId,
      bankName: data.bankName,
      accountNumber: data.accountNumber,
      accountName: data.accountName,
      isPrimary,
    },
  })

  revalidatePath(`/employees/${data.employeeId}/bank-accounts`)
}
