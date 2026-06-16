import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import { StatCard } from '@/components/admin/stat-card'

export default async function AdminOverviewPage() {
  const session = await getServerSession(authOptions)
  if (!session || session.user.role !== 'SUPER_ADMIN') redirect('/dashboard')

  const [
    totalCompanies,
    totalUsers,
    totalEmployees,
    totalPayrollRuns,
    recentRuns,
  ] = await Promise.all([
    prisma.company.count(),
    prisma.user.count(),
    prisma.employee.count(),
    prisma.payrollRun.count(),
    prisma.payrollRun.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: { payrollPeriod: { include: { company: { select: { name: true } } } } },
    }),
  ])

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Platform Overview</h1>
        <p className="text-sm text-gray-400 mt-1">PayrollOS Global — All companies</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Companies" value={totalCompanies} color="blue" />
        <StatCard label="Users" value={totalUsers} color="green" />
        <StatCard label="Employees" value={totalEmployees} color="purple" />
        <StatCard label="Payroll Runs" value={totalPayrollRuns} color="yellow" />
      </div>

      <div>
        <h2 className="text-sm font-medium text-gray-300 mb-3">Recent Payroll Runs</h2>
        <div className="bg-gray-800 rounded-xl overflow-hidden">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Company</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Status</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {recentRuns.map(run => (
                <tr key={run.id}>
                  <td className="px-5 py-3 text-sm text-gray-300">
                    {run.payrollPeriod?.company?.name ?? '—'}
                  </td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded font-medium ${
                      run.status === 'FINALIZED' ? 'bg-green-900/50 text-green-400' :
                      run.status === 'FAILED' ? 'bg-red-900/50 text-red-400' :
                      'bg-gray-700 text-gray-300'
                    }`}>{run.status}</span>
                  </td>
                  <td className="px-5 py-3 text-sm text-gray-400">
                    {new Date(run.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
