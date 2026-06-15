import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { inviteUser, deactivateUser } from '@/lib/actions/settings'

const ROLES = [
  'COMPANY_ADMIN', 'PAYROLL_MANAGER', 'HR_MANAGER', 'MANAGER', 'ACCOUNTANT', 'EMPLOYEE'
]

const SETTING_TABS = [
  { href: '/settings', label: 'Company' },
  { href: '/settings/pay-schedules', label: 'Pay Schedules' },
  { href: '/settings/users', label: 'Users' },
  { href: '/settings/approval-workflows', label: 'Approval Workflows' },
]

export default async function UsersSettingsPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const users = await prisma.user.findMany({
    where: { companyId: session.user.companyId },
    orderBy: { createdAt: 'asc' },
    select: { id: true, email: true, role: true, deletedAt: true, createdAt: true },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Settings</h1>
      </div>

      <div className="border-b border-gray-200">
        <nav className="-mb-px flex gap-6">
          {SETTING_TABS.map(tab => (
            <Link key={tab.href} href={tab.href}
              className={`border-b-2 pb-3 text-sm font-medium ${tab.href === '/settings/users' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
              {tab.label}
            </Link>
          ))}
        </nav>
      </div>

      <form action={inviteUser} className="bg-white rounded-lg border border-gray-200 p-6 space-y-4 max-w-lg">
        <h2 className="text-sm font-medium text-gray-700">Invite User</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600">Email *</label>
            <input name="email" type="email" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">Role *</label>
            <select name="role" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm">
              {ROLES.map(r => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
        </div>
        <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">
          Invite User
        </button>
      </form>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Joined</th>
              <th className="relative px-6 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {users.map(user => {
              const isActive = !user.deletedAt
              return (
                <tr key={user.id}>
                  <td className="px-6 py-4 text-sm text-gray-900">{user.email}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{user.role.replace(/_/g, ' ')}</td>
                  <td className="px-6 py-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-400">{new Date(user.createdAt).toLocaleDateString()}</td>
                  <td className="px-6 py-4 text-right">
                    {user.id !== session.user.id && isActive && (
                      <form action={deactivateUser}>
                        <input type="hidden" name="userId" value={user.id} />
                        <button type="submit" className="text-xs text-red-600 hover:text-red-800">Deactivate</button>
                      </form>
                    )}
                    {user.id === session.user.id && <span className="text-xs text-gray-400">You</span>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
