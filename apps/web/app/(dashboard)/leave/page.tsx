import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { LeaveRequestCard } from '@/components/leave/leave-request-card'

export default async function LeavePage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const requests = await prisma.leaveRequest.findMany({
    where: {
      employee: { companyId: session.user.companyId, deletedAt: null },
    },
    include: {
      leaveType: { select: { name: true, paid: true } },
      employee: { include: { profile: { select: { firstName: true, lastName: true } } } },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  })

  const pending = requests.filter(r => r.status === 'PENDING')
  const others = requests.filter(r => r.status !== 'PENDING')

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">Leave</h1>
        <div className="flex gap-3">
          <Link href="/leave/types" className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
            Leave Types
          </Link>
          <Link href="/leave/request" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">
            + Request Leave
          </Link>
        </div>
      </div>

      {pending.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-gray-700">Pending Approval ({pending.length})</h2>
          {pending.map(r => <LeaveRequestCard key={r.id} request={r as any} />)}
        </div>
      )}

      {others.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-gray-700">Past Requests</h2>
          {others.map(r => <LeaveRequestCard key={r.id} request={r as any} />)}
        </div>
      )}

      {requests.length === 0 && (
        <div className="text-center py-12 bg-white rounded-lg border border-dashed border-gray-300">
          <p className="text-gray-500">No leave requests yet.</p>
        </div>
      )}
    </div>
  )
}
