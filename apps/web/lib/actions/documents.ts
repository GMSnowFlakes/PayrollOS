'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const uploadDocSchema = z.object({
  name: z.string().min(1, 'Name required'),
  type: z.string().min(1, 'Type required'),
  employeeId: z.string().optional(),
})

export async function uploadDocument(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const data = uploadDocSchema.parse({
    name: formData.get('name'),
    type: formData.get('type'),
    employeeId: formData.get('employeeId') || undefined,
  })

  // In production: upload file to Cloudflare R2 and get the real URL
  const fileUrl = `documents/${session.user.companyId}/${Date.now()}-${data.name}`

  await prisma.document.create({
    data: {
      name: data.name,
      type: data.type,
      fileUrl,
      companyId: session.user.companyId,
      employeeId: data.employeeId ?? null,
      uploadedBy: session.user.id,
    },
  })

  revalidatePath('/documents')
}

export async function deleteDocument(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const roles = ['SUPER_ADMIN', 'COMPANY_ADMIN', 'HR_MANAGER']
  if (!roles.includes(session.user.role)) throw new Error('Forbidden')

  const documentId = formData.get('documentId') as string

  await prisma.document.deleteMany({
    where: { id: documentId, companyId: session.user.companyId },
  })

  revalidatePath('/documents')
}
