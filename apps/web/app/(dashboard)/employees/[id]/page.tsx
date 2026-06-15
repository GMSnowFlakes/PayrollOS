import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { EmployeeStatusBadge } from '@/components/employees/employee-status-badge'

const TABS = [
  { href: '', label: 'Overview' },
  { href: '/profile', label: 'Profile' },
  { href: '/compensation', label: 'Compensation' },
  { href: '/bank-accounts', label: 'Bank Accounts' },
  { href: '/government-ids', label: 'Gov IDs' },
  { href: '/documents', label: 'Documents' },
]

export default async function EmployeeDetailPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const employee = await prisma.employee.findFirst({
    where: { id: params.id, companyId: session.user.companyId, deletedAt: null },
    include: {
      profile: true,
      compensationHistory: { orderBy: { effectiveDate: 'desc' }, take: 1 },
      bankAccounts: { where: { isPrimary: true } },
      governmentIds: true,
    },
  })

  if (!employee) notFound()

  const currentComp = employee.compensationHistory[0]
  const fullName = employee.profile
    ? `${employee.profile.firstName} ${employee.profile.lastName}`
    : 'Unknown Employee'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-full bg-slate-700 flex items-center justify-center text-white text-xl font-semibold">
            {employee.profile ? `${employee.profile.firstName[0]}${employee.profile.lastName[0]}` : '??'}
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">{fullName}</h1>
            <p className="text-sm text-gray-500">#{employee.employeeNumber}</p>
          </div>
          <EmployeeStatusBadge status={employee.status as any} />
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex gap-6">
          {TABS.map(tab => (
            <Link
              key={tab.href}
              href={`/employees/${params.id}${tab.href}`}
              className="border-b-2 border-transparent pb-3 text-sm font-medium text-gray-500 hover:text-gray-700 hover:border-gray-300"
            >
              {tab.label}
            </Link>
          ))}
        </nav>
      </div>

      {/* Overview cards */}
      <div className="grid grid-cols-3 gap-6">
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <p className="text-sm text-gray-500">Current Salary</p>
          <p className="mt-1 text-2xl font-semibold text-gray-900">
            {currentComp ? `${currentComp.currency} ${Number(currentComp.baseSalary).toLocaleString()}` : '—'}
          </p>
          <p className="text-xs text-gray-400 mt-1">{currentComp?.payFrequency?.replace('_', '-') ?? ''}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <p className="text-sm text-gray-500">Hire Date</p>
          <p className="mt-1 text-2xl font-semibold text-gray-900">
            {new Date(employee.hireDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <p className="text-sm text-gray-500">Government IDs</p>
          <p className="mt-1 text-2xl font-semibold text-gray-900">{employee.governmentIds.length}</p>
        </div>
      </div>
    </div>
  )
}
