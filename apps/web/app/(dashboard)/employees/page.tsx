import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { EmployeeTable } from '@/components/employees/employee-table'

export default async function EmployeesPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const employees = await prisma.employee.findMany({
    where: {
      companyId: session.user.companyId,
      deletedAt: null,
    },
    include: {
      profile: {
        select: { firstName: true, lastName: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Employees</h1>
          <p className="mt-1 text-sm text-gray-500">{employees.length} total employees</p>
        </div>
        <Link
          href="/employees/new"
          className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
        >
          + Add Employee
        </Link>
      </div>
      <EmployeeTable employees={employees} />
    </div>
  )
}
