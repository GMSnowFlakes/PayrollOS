import Link from 'next/link'
import { LeaveStatusBadge } from './leave-status-badge'

type LeaveRequest = {
  id: string
  startDate: Date
  endDate: Date
  status: string
  reason: string | null
  leaveType: { name: string; paid: boolean }
  employee: { profile: { firstName: string; lastName: string } | null }
}

export function LeaveRequestCard({ request }: { request: LeaveRequest }) {
  const days = Math.ceil((new Date(request.endDate).getTime() - new Date(request.startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1
  const name = request.employee.profile
    ? `${request.employee.profile.firstName} ${request.employee.profile.lastName}`
    : 'Unknown Employee'

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-900">{name}</p>
          <p className="text-xs text-gray-500 mt-0.5">
            {request.leaveType.name} • {days} day{days !== 1 ? 's' : ''} • {request.leaveType.paid ? 'Paid' : 'Unpaid'}
          </p>
          <p className="text-xs text-gray-400 mt-0.5">
            {new Date(request.startDate).toLocaleDateString()} – {new Date(request.endDate).toLocaleDateString()}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <LeaveStatusBadge status={request.status as any} />
          <Link href={`/leave/${request.id}`} className="text-sm text-blue-600 hover:text-blue-800">View →</Link>
        </div>
      </div>
      {request.reason && (
        <p className="mt-3 text-xs text-gray-500 italic">"{request.reason}"</p>
      )}
    </div>
  )
}
