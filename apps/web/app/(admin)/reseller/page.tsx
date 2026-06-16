import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import { StatCard } from '@/components/admin/stat-card'

export default async function ResellerPortalPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  if (!['SUPER_ADMIN', 'RESELLER_ADMIN'].includes(session.user.role)) {
    redirect('/dashboard')
  }

  const resellerId = session.user.resellerId

  const companies = resellerId
    ? await prisma.company.findMany({
        where: { resellerId },
        include: { _count: { select: { employees: true } } },
        orderBy: { createdAt: 'desc' },
      })
    : []

  const totalEmployees = companies.reduce((sum, c) => sum + c._count.employees, 0)

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Reseller Portal</h1>
        <p className="text-sm text-gray-400 mt-1">Manage your client companies</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <StatCard label="Companies" value={companies.length} color="blue" />
        <StatCard label="Total Employees" value={totalEmployees} color="green" />
      </div>

      <div>
        <h2 className="text-sm font-medium text-gray-300 mb-3">Your Companies</h2>
        {companies.length === 0 ? (
          <div className="bg-gray-800 rounded-xl p-12 text-center">
            <p className="text-sm text-gray-500">No companies assigned to this reseller yet.</p>
          </div>
        ) : (
          <div className="bg-gray-800 rounded-xl overflow-hidden">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Company</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Country</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Employees</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Currency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {companies.map(c => (
                  <tr key={c.id}>
                    <td className="px-5 py-3 text-sm font-medium text-white">{c.name}</td>
                    <td className="px-5 py-3 text-sm text-gray-300">{c.countryCode}</td>
                    <td className="px-5 py-3 text-sm text-gray-300">{c._count.employees}</td>
                    <td className="px-5 py-3 text-sm text-gray-300">{c.currency}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
