import { auth } from '@/auth'
import { prisma } from '@payrollos/db'
import { NextResponse } from 'next/server'

export async function PATCH() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const result = await prisma.notification.updateMany({
    where: { userId: session.user.id, readAt: null },
    data: { readAt: new Date() },
  })

  return NextResponse.json({ updated: result.count })
}
