import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import Link from 'next/link'

const DEFAULT_TASKS_COUNT = 10

export default async function OnboardingPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const newHires = await prisma.employee.findMany({
    where: {
      companyId: session.user.companyId,
      status: 'ACTIVE',
      hireDate: { gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) },
    },
    include: { profile: true },
    orderBy: { hireDate: 'desc' },
    take: 20,
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Onboarding</h1>
          <p className="text-sm text-gray-500 mt-0.5">New hires in the last 90 days</p>
        </div>
      </div>

      {newHires.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <p className="text-sm text-gray-400">No active onboarding employees.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {newHires.map(emp => {
            const name = emp.profile
              ? `${emp.profile.firstName} ${emp.profile.lastName}`
              : emp.employeeNumber
            return (
              <Link
                key={emp.id}
                href={`/onboarding/${emp.id}`}
                className="bg-white rounded-lg border border-gray-200 p-5 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-sm font-semibold">
                    {name[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{name}</p>
                    <p className="text-xs text-gray-400">
                      Hired {emp.hireDate ? new Date(emp.hireDate).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                </div>
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                    <span>Checklist</span>
                    <span>{DEFAULT_TASKS_COUNT} tasks</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5">
                    <div className="bg-blue-600 h-1.5 rounded-full w-0" />
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
