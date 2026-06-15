'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const updateCompanySchema = z.object({
  name: z.string().min(1, 'Company name required'),
  countryCode: z.string().length(2),
  timezone: z.string().min(1),
  currency: z.string().min(3).max(3),
})

export async function updateCompanySettings(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const roles = ['SUPER_ADMIN', 'COMPANY_ADMIN']
  if (!roles.includes(session.user.role)) throw new Error('Forbidden')

  const data = updateCompanySchema.parse(Object.fromEntries(formData))

  await prisma.company.update({
    where: { id: session.user.companyId },
    data: {
      name: data.name,
      countryCode: data.countryCode,
      timezone: data.timezone,
      currency: data.currency,
    },
  })

  revalidatePath('/settings')
}

export async function inviteUser(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const roles = ['SUPER_ADMIN', 'COMPANY_ADMIN']
  if (!roles.includes(session.user.role)) throw new Error('Forbidden')

  const email = formData.get('email') as string
  const role = formData.get('role') as string

  if (!email || !role) throw new Error('Email and role are required')

  const existing = await prisma.user.findFirst({
    where: { email, companyId: session.user.companyId },
  })
  if (existing) throw new Error('User with this email already exists in this company')

  const tempPassword = Math.random().toString(36).slice(-12)
  const { hash } = await import('bcryptjs')
  const hashedPassword = await hash(tempPassword, 12)

  await prisma.user.create({
    data: {
      email,
      hashedPassword,
      role: role as any,
      companyId: session.user.companyId,
    },
  })

  revalidatePath('/settings/users')
}

export async function deactivateUser(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const roles = ['SUPER_ADMIN', 'COMPANY_ADMIN']
  if (!roles.includes(session.user.role)) throw new Error('Forbidden')

  const userId = formData.get('userId') as string
  if (!userId) throw new Error('User ID required')

  if (userId === session.user.id) throw new Error('Cannot deactivate your own account')

  await prisma.user.update({
    where: { id: userId, companyId: session.user.companyId },
    data: { deletedAt: new Date() },
  })

  revalidatePath('/settings/users')
}
