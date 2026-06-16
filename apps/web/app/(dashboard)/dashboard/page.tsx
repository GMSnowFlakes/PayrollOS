import { requireCompany } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import Link from 'next/link'

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function statusColor(status: string) {
  const s = status.toUpperCase()
  if (s === 'FINALIZED' || s === 'APPROVED') return 'bg-green-100 text-green-800'
  if (s === 'PROCESSING' || s === 'PENDING' || s === 'AWAITING_APPROVAL') return 'bg-yellow-100 text-yellow-800'
  if (s === 'FAILED' || s === 'CANCELLED') return 'bg-red-100 text-red-800'
  return 'bg-gray-100 text-gray-700'
}

function fmt(date: Date) {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default async function DashboardPage() {
  const session = await requireCompany()
  const companyId = session.user.companyId

  const [employeeCount, pendingLeave, recentRuns, upcomingFilings] = await Promise.all([
    prisma.employee.count({ where: { companyId, deletedAt: null } }),
    prisma.leaveRequest.findMany({
      where: {
        status: 'PENDING',
        employee: { companyId },
      },
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        employee: { include: { profile: true } },
        leaveType: true,
      },
    }),
    prisma.payrollRun.findMany({
      where: { payrollPeriod: { companyId } },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: { payrollPeriod: true },
    }),
    prisma.complianceFiling.count({
      where: { companyId, status: 'pending' },
    }),
  ])

  const lastRun = recentRuns[0]

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">
          {getGreeting()}, {session.user.email}
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          Here&apos;s what&apos;s happening with your company today.
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <StatCard label="Total Employees" value={String(employeeCount)} />
        <StatCard
          label="Pending Leave Requests"
          value={String(pendingLeave.length)}
          color={pendingLeave.length > 0 ? 'yellow' : 'blue'}
        />
        <StatCard
          label="Last Payroll Status"
          value={lastRun ? lastRun.status.replace(/_/g, ' ') : 'No runs yet'}
          color={
            lastRun?.status === 'FINALIZED' || lastRun?.status === 'APPROVED'
              ? 'green'
              : lastRun?.status === 'FAILED'
                ? 'red'
                : 'blue'
          }
        />
        <StatCard
          label="Upcoming Filings"
          value={String(upcomingFilings)}
          color={upcomingFilings > 0 ? 'yellow' : 'green'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Recent Payroll Runs */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-800">Recent Payroll Runs</h2>
            <Link href="/payroll" className="text-sm text-blue-600 hover:underline">
              View all
            </Link>
          </div>
          {recentRuns.length === 0 ? (
            <p className="px-5 py-8 text-sm text-slate-400 text-center">No payroll runs yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-slate-500 text-xs uppercase bg-slate-50">
                  <th className="px-5 py-3 text-left font-medium">Period</th>
                  <th className="px-5 py-3 text-left font-medium">Status</th>
                  <th className="px-5 py-3 text-left font-medium">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentRuns.map((run) => (
                  <tr key={run.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3 text-slate-700">
                      {fmt(run.payrollPeriod.startDate)} – {fmt(run.payrollPeriod.endDate)}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${statusColor(run.status)}`}
                      >
                        {run.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-500">{fmt(run.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pending Leave Requests */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-800">Pending Leave Requests</h2>
            <Link href="/leave" className="text-sm text-blue-600 hover:underline">
              View all
            </Link>
          </div>
          {pendingLeave.length === 0 ? (
            <p className="px-5 py-8 text-sm text-slate-400 text-center">No pending leave requests.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-slate-500 text-xs uppercase bg-slate-50">
                  <th className="px-5 py-3 text-left font-medium">Employee</th>
                  <th className="px-5 py-3 text-left font-medium">Type</th>
                  <th className="px-5 py-3 text-left font-medium">Dates</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pendingLeave.map((req) => {
                  const name = req.employee.profile
                    ? `${req.employee.profile.firstName} ${req.employee.profile.lastName}`
                    : req.employee.employeeNumber
                  return (
                    <tr key={req.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3 font-medium text-slate-800">{name}</td>
                      <td className="px-5 py-3 text-slate-600">{req.leaveType.name}</td>
                      <td className="px-5 py-3 text-slate-500">
                        {fmt(req.startDate)} – {fmt(req.endDate)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="font-semibold text-slate-800 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { emoji: '💰', label: 'Run Payroll', href: '/payroll/run' },
            { emoji: '👤', label: 'Add Employee', href: '/employees/new' },
            { emoji: '📁', label: 'Upload Document', href: '/documents/upload' },
            { emoji: '📊', label: 'View Reports', href: '/reports' },
            { emoji: '⚖️', label: 'Compliance', href: '/compliance' },
            { emoji: '📅', label: 'Manage Leave', href: '/leave' },
          ].map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="flex flex-col items-center gap-2 p-4 bg-white rounded-xl border border-slate-200 hover:border-blue-400 hover:shadow-sm transition-all group"
            >
              <span className="text-2xl">{action.emoji}</span>
              <span className="text-xs font-medium text-slate-600 group-hover:text-blue-600 text-center">
                {action.label}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}

function StatCard({
  label,
  value,
  color = 'blue',
}: {
  label: string
  value: string
  color?: 'blue' | 'green' | 'yellow' | 'red'
}) {
  const colorMap = {
    blue: 'text-slate-900',
    green: 'text-green-600',
    yellow: 'text-yellow-600',
    red: 'text-red-600',
  }
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <p className="text-sm text-slate-500 mb-2">{label}</p>
      <p className={`text-2xl font-bold ${colorMap[color]}`}>{value}</p>
    </div>
  )
}
