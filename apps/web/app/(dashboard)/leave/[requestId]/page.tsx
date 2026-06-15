import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect, notFound } from 'next/navigation'
import { LeaveStatusBadge } from '@/components/leave/leave-status-badge'
import { approveLeaveRequest } from '@/lib/actions/leave'

export default async function LeaveRequestDetailPage({ params }: { params: { requestId: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const request = await prisma.leaveRequest.findFirst({
    where: {
      id: params.requestId,
      employee: { companyId: session.user.companyId },
    },
    include: {
      leaveType: true,
      employee: { include: { profile: { select: { firstName: true, lastName: true } } } },
    },
  })

  if (!request) notFound()

  const days = Math.ceil((new Date(request.endDate).getTime() - new Date(request.startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1
  const name = request.employee.profile
    ? `${request.employee.profile.firstName} ${request.employee.profile.lastName}`
    : 'Unknown'

  const canAction = request.status === 'PENDING' &&
    ['SUPER_ADMIN', 'COMPANY_ADMIN', 'HR_MANAGER', 'MANAGER'].includes(session.user.role)

  return (
    <div className="max-w-lg space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold text-gray-900">Leave Request</h1>
        <LeaveStatusBadge status={request.status as any} />
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <dl className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-gray-500">Employee</dt>
            <dd className="font-medium text-gray-900 mt-0.5">{name}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Leave Type</dt>
            <dd className="font-medium text-gray-900 mt-0.5">{request.leaveType.name}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Period</dt>
            <dd className="font-medium text-gray-900 mt-0.5">
              {new Date(request.startDate).toLocaleDateString()} – {new Date(request.endDate).toLocaleDateString()}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Duration</dt>
            <dd className="font-medium text-gray-900 mt-0.5">{days} day{days !== 1 ? 's' : ''}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Paid</dt>
            <dd className="font-medium text-gray-900 mt-0.5">{request.leaveType.paid ? 'Yes' : 'No'}</dd>
          </div>
        </dl>
        {request.reason && (
          <div>
            <p className="text-sm text-gray-500">Reason</p>
            <p className="mt-0.5 text-sm text-gray-900 italic">"{request.reason}"</p>
          </div>
        )}
      </div>

      {canAction && (
        <div className="flex gap-3">
          <form action={approveLeaveRequest} className="flex-1">
            <input type="hidden" name="requestId" value={request.id} />
            <input type="hidden" name="action" value="approve" />
            <button type="submit" className="w-full py-2.5 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700">
              ✓ Approve
            </button>
          </form>
          <form action={approveLeaveRequest} className="flex-1">
            <input type="hidden" name="requestId" value={request.id} />
            <input type="hidden" name="action" value="reject" />
            <button type="submit" className="w-full py-2.5 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700">
              ✗ Reject
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
