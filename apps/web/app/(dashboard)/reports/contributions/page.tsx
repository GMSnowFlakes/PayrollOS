import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'

export default async function ContributionsReportPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  // Get contributions for the most recent finalized run
  const latestRun = await prisma.payrollRun.findFirst({
    where: {
      payrollPeriod: { companyId: session.user.companyId },
      status: 'FINALIZED',
    },
    include: {
      payrollPeriod: { select: { startDate: true, endDate: true } },
      payrollEntries: {
        include: {
          contributions: true,
          employee: { include: { profile: { select: { firstName: true, lastName: true } } } },
        },
      },
    },
    orderBy: { finalizedAt: 'desc' },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Contributions Report</h1>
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
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Employee Share</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Employer Share</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {latestRun.payrollEntries.flatMap(entry =>
                entry.contributions.map(c => {
                  const name = entry.employee.profile
                    ? `${entry.employee.profile.firstName} ${entry.employee.profile.lastName}`
                    : 'Unknown'
                  const empShare = Number(c.employeeShare)
                  const erShare = Number(c.employerShare)
                  return (
                    <tr key={c.id}>
                      <td className="px-6 py-4 text-sm text-gray-900">{name}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{c.contributionType}</td>
                      <td className="px-6 py-4 text-sm text-right text-gray-900">{empShare.toLocaleString()}</td>
                      <td className="px-6 py-4 text-sm text-right text-gray-900">{erShare.toLocaleString()}</td>
                      <td className="px-6 py-4 text-sm text-right font-medium text-gray-900">{(empShare + erShare).toLocaleString()}</td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
