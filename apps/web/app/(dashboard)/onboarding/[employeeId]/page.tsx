import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect, notFound } from 'next/navigation'
import { createOnboardingTasks, completeOnboardingTask } from '@/lib/actions/onboarding'

const DEFAULT_TASKS = [
  'Complete personal information form',
  'Submit government-issued IDs',
  'Provide bank account details',
  'Sign employment contract',
  'Complete tax forms',
  'IT equipment setup',
  'Security access provisioned',
  'Benefits enrollment',
  'Meet with manager',
  'Complete company policy acknowledgement',
]

export default async function OnboardingDetailPage({
  params,
}: {
  params: { employeeId: string }
}) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const employee = await prisma.employee.findFirst({
    where: { id: params.employeeId, companyId: session.user.companyId },
    include: { profile: true },
  })

  if (!employee) notFound()

  const name = employee.profile
    ? `${employee.profile.firstName} ${employee.profile.lastName}`
    : employee.employeeNumber

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Onboarding: {name}</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Hired {employee.hireDate ? new Date(employee.hireDate).toLocaleDateString() : 'N/A'}
        </p>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100">
        {DEFAULT_TASKS.map((task, idx) => (
          <div key={task} className="flex items-center gap-4 px-6 py-4">
            <div className="w-5 h-5 rounded border-2 border-gray-300 flex items-center justify-center flex-shrink-0">
              <span className="text-xs text-gray-400">{idx + 1}</span>
            </div>
            <p className="text-sm text-gray-700 flex-1">{task}</p>
            <form action={completeOnboardingTask}>
              <input type="hidden" name="taskTitle" value={task} />
              <input type="hidden" name="employeeId" value={params.employeeId} />
              <button
                type="submit"
                className="text-xs text-blue-600 hover:text-blue-800 border border-blue-200 px-2 py-0.5 rounded"
              >
                Mark done
              </button>
            </form>
          </div>
        ))}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-800">
          Complete all tasks to finish the onboarding process for this employee.
        </p>
      </div>
    </div>
  )
}
