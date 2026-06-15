// packages/core/src/audit.ts
import { prisma } from '@payrollos/db'

export async function createAuditLog(params: {
  companyId: string
  userId: string
  action: string
  resourceType: string
  resourceId: string
  diff?: Record<string, unknown>
  ipAddress?: string
}) {
  return prisma.auditLog.create({
    data: {
      companyId: params.companyId,
      userId: params.userId,
      action: params.action,
      resourceType: params.resourceType,
      resourceId: params.resourceId,
      diffJson: params.diff ?? {},
      ipAddress: params.ipAddress,
    },
  })
}
