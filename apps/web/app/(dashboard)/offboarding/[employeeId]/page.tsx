import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect, notFound } from 'next/navigation'

const CLEARANCE_STEPS = [
  { id: 'final_payroll', label: 'Final payroll processed' },
  { id: 'equipment_returned', label: 'Equipment returned' },
  { id: 'access_revoked', label: 'System access revoked' },
  { id: 'documents_collected', label: 'Exit documents collected' },
  { id: 'clearance_signed', label: 'Clearance form signed' },
  { id: 'reference_letter', label: 'Reference letter issued' },
]

export default async function OffboardingDetailPage({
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
        <h1 className="text-2xl font-semibold text-gray-900">Offboarding: {name}</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Status: <span className="font-medium">{employee.status}</span>
          {employee.terminationDate && (
            <> &middot; Termination date: {new Date(employee.terminationDate).toLocaleDateString()}</>
          )}
        </p>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100">
        {CLEARANCE_STEPS.map((step, idx) => (
          <div key={step.id} className="flex items-center gap-4 px-6 py-4">
            <div className="w-6 h-6 rounded-full border-2 border-gray-300 flex items-center justify-center text-xs text-gray-500 flex-shrink-0">
              {idx + 1}
            </div>
            <p className="text-sm text-gray-700 flex-1">{step.label}</p>
            <div className="ml-auto">
              <button className="text-xs text-blue-600 hover:text-blue-800 border border-blue-200 px-2 py-0.5 rounded">
                Mark done
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
        <p className="text-sm text-amber-800">
          Ensure all clearance steps are complete before archiving this employee record.
        </p>
      </div>
    </div>
  )
}
