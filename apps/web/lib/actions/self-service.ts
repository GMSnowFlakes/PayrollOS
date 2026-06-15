'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const updateProfileSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().optional(),
  address: z.string().optional(),
})

export async function updateProfile(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const data = updateProfileSchema.parse(Object.fromEntries(formData))

  const employee = await prisma.employee.findFirst({
    where: { userId: session.user.id, companyId: session.user.companyId },
  })
  if (!employee) throw new Error('Employee not found')

  await prisma.employeeProfile.upsert({
    where: { employeeId: employee.id },
    create: {
      employeeId: employee.id,
      firstName: data.firstName,
      lastName: data.lastName,
    },
    update: {
      firstName: data.firstName,
      lastName: data.lastName,
    },
  })

  revalidatePath('/self-service/profile')
}

const submitExpenseSchema = z.object({
  category: z.string().min(1),
  amount: z.string().min(1),
  currency: z.string().min(1),
  description: z.string().min(1),
})

export async function submitExpenseClaim(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const data = submitExpenseSchema.parse(Object.fromEntries(formData))

  const employee = await prisma.employee.findFirst({
    where: { userId: session.user.id, companyId: session.user.companyId },
  })
  if (!employee) throw new Error('Employee not found')

  await prisma.expenseClaim.create({
    data: {
      employeeId: employee.id,
      category: data.category,
      amount: parseFloat(data.amount),
      currency: data.currency,
      description: data.description,
      status: 'PENDING',
    },
  })

  revalidatePath('/self-service/expenses')
}