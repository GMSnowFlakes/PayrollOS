import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function SelfServicePage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const employee = await prisma.employee.findFirst({
    where: { userId: session.user.id, companyId: session.user.companyId },
    include: {
      profile: true,
      compensationHistory: { orderBy: { effectiveDate: 'desc' }, take: 1 },
      leaveBalances: { include: { leaveType: true } },
      payrollEntries: {
        orderBy: { createdAt: 'desc' },
        take: 3,
        include: {
          payrollRun: {
            include: { payrollPeriod: { select: { startDate: true, endDate: true } } },
          },
        },
      },
    },
  })

  const currentComp = employee?.compensationHistory[0]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">
          Hello, {employee?.profile?.firstName ?? session.user.email?.split('@')[0]} 👋
        </h1>
        <p className="mt-1 text-sm text-gray-500">Your personal workspace</p>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-3 gap-6">
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <p className="text-sm text-gray-500">Current Salary</p>
          <p className="mt-1 text-2xl font-bold text-gray-900">
            {currentComp ? `${currentComp.currency} ${Number(currentComp.baseSalary).toLocaleString()}` : '—'}
          </p>
          <p className="text-xs text-gray-400 mt-1">{currentComp?.payFrequency?.replace('_', '-') ?? ''}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <p className="text-sm text-gray-500">Leave Balances</p>
          <div className="mt-2 space-y-1">
            {employee?.leaveBalances.slice(0, 3).map(lb => (
              <div key={lb.id} className="flex justify-between text-sm">
                <span className="text-gray-600">{lb.leaveType.name}</span>
                <span className="font-medium">{lb.balance} days</span>
              </div>
            )) ?? <p className="text-sm text-gray-400">No balances</p>}
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <p className="text-sm text-gray-500">Recent Payslips</p>
          <div className="mt-2 space-y-1">
            {employee?.payrollEntries.slice(0, 3).map(entry => (
              <Link key={entry.id} href={`/self-service/payslips/${entry.id}`} className="flex justify-between text-sm hover:text-blue-600">
                <span className="text-gray-600">
                  {new Date(entry.payrollRun.payrollPeriod.endDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                </span>
                <span className="font-medium">{entry.currency} {Number(entry.netPay).toLocaleString()}</span>
              </Link>
            )) ?? <p className="text-sm text-gray-400">No payslips yet</p>}
          </div>
        </div>
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { href: '/self-service/payslips', label: 'View Payslips', icon: '📄' },
          { href: '/leave/request', label: 'Request Leave', icon: '🌴' },
          { href: '/self-service/profile', label: 'Update Profile', icon: '👤' },
          { href: '/self-service/expenses', label: 'Submit Expense', icon: '💸' },
        ].map(link => (
          <Link key={link.href} href={link.href}
            className="bg-white rounded-lg border border-gray-200 p-5 text-center hover:border-blue-300 hover:shadow-sm transition-all">
            <span className="text-2xl">{link.icon}</span>
            <p className="mt-2 text-sm font-medium text-gray-700">{link.label}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}
