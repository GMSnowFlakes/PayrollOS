import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'

export default async function AdminUsersPage() {
  const session = await getServerSession(authOptions)
  if (!session || session.user.role !== 'SUPER_ADMIN') redirect('/dashboard')

  const users = await prisma.user.findMany({
    include: { company: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
    take: 100,
  })

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Users ({users.length})</h1>

      <div className="bg-gray-800 rounded-xl overflow-hidden">
        <table className="min-w-full">
          <thead>
            <tr className="border-b border-gray-700">
              <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Email</th>
              <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Role</th>
              <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Company</th>
              <th className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-700">
            {users.map(u => (
              <tr key={u.id}>
                <td className="px-5 py-3 text-sm text-gray-200">{u.email}</td>
                <td className="px-5 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded font-medium ${
                    u.role === 'SUPER_ADMIN' ? 'bg-red-900/50 text-red-400' :
                    u.role === 'COMPANY_ADMIN' ? 'bg-blue-900/50 text-blue-400' :
                    'bg-gray-700 text-gray-300'
                  }`}>{u.role}</span>
                </td>
                <td className="px-5 py-3 text-sm text-gray-400">{u.company?.name ?? '—'}</td>
                <td className="px-5 py-3 text-sm text-gray-400">
                  {new Date(u.createdAt).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
