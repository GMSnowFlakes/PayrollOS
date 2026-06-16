import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'

export default async function AdminCompaniesPage() {
  const session = await getServerSession(authOptions)
  if (!session || session.user.role !== 'SUPER_ADMIN') redirect('/dashboard')

  const companies = await prisma.company.findMany({
    include: {
      _count: { select: { employees: true, users: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Companies ({companies.length})</h1>

      <div className="bg-gray-800 rounded-xl overflow-hidden">
        <table className="min-w-full">
          <thead>
            <tr className="border-b border-gray-700">
              <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Company</th>
              <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Country</th>
              <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Employees</th>
              <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Users</th>
              <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Currency</th>
              <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-700">
            {companies.map(c => (
              <tr key={c.id} className="hover:bg-gray-750">
                <td className="px-5 py-3 text-sm font-medium text-white">{c.name}</td>
                <td className="px-5 py-3 text-sm text-gray-300">{c.countryCode}</td>
                <td className="px-5 py-3 text-sm text-gray-300">{c._count.employees}</td>
                <td className="px-5 py-3 text-sm text-gray-300">{c._count.users}</td>
                <td className="px-5 py-3 text-sm text-gray-300">{c.currency}</td>
                <td className="px-5 py-3 text-sm text-gray-400">
                  {new Date(c.createdAt).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
