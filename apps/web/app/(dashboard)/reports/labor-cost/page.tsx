import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'

export default async function LaborCostPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const latestRun = await prisma.payrollRun.findFirst({
    where: {
      payrollPeriod: { companyId: session.user.companyId },
      status: 'FINALIZED',
    },
    include: {
      payrollPeriod: { select: { startDate: true, endDate: true } },
      payrollEntries: {
        include: {
          contributions: { select: { employerShare: true } },
          employee: { include: { profile: { select: { firstName: true, lastName: true } } } },
        },
      },
    },
    orderBy: { finalizedAt: 'desc' },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Labor Cost Report</h1>
        {latestRun && (
          <p className="mt-1 text-sm text-gray-500">
            Period: {new Date(latestRun.payrollPeriod.startDate).toLocaleDateString()} – {new Date(latestRun.payrollPeriod.endDate).toLocaleDateString()}
          </p>
        )}
      </div>

      {!latestRun ? (
        <div className="text-center py-12 bg-white rounded-lg border border-dashed border-gray-300">
          <p className="text-gray-500">No finalized payroll runs yet.</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Employee</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Gross Pay</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Employer Contributions</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {latestRun.payrollEntries.map(entry => {
                const name = entry.employee.profile
                  ? `${entry.employee.profile.firstName} ${entry.employee.profile.lastName}`
                  : 'Unknown'
                const gross = Number(entry.grossPay)
                const erContribs = entry.contributions.reduce((sum, c) => sum + Number(c.employerShare), 0)
                const total = gross + erContribs
                return (
                  <tr key={entry.id}>
                    <td className="px-6 py-4 text-sm text-gray-900">{name}</td>
                    <td className="px-6 py-4 text-sm text-right text-gray-900">{gross.toLocaleString()}</td>
                    <td className="px-6 py-4 text-sm text-right text-gray-900">{erContribs.toLocaleString()}</td>
                    <td className="px-6 py-4 text-sm text-right font-bold text-gray-900">{total.toLocaleString()}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
