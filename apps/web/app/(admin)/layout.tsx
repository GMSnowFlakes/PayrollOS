import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const adminRoles = ['SUPER_ADMIN', 'RESELLER_ADMIN']
  if (!adminRoles.includes(session.user.role)) redirect('/dashboard')

  const isSuperAdmin = session.user.role === 'SUPER_ADMIN'

  return (
    <div className="min-h-screen bg-gray-950 flex">
      {/* Admin sidebar */}
      <aside className="w-56 bg-gray-900 flex flex-col py-6">
        <div className="px-4 mb-6">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            {isSuperAdmin ? 'Platform Admin' : 'Reseller Portal'}
          </p>
        </div>
        <nav className="flex-1 px-2 space-y-1">
          {isSuperAdmin && (
            <>
              <Link href="/admin" className="flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg">
                Platform Overview
              </Link>
              <Link href="/admin/companies" className="flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg">
                Companies
              </Link>
              <Link href="/admin/users" className="flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg">
                Users
              </Link>
            </>
          )}
          {!isSuperAdmin && (
            <Link href="/reseller" className="flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg">
              My Companies
            </Link>
          )}
        </nav>
        <div className="px-4 pt-4 border-t border-gray-800">
          <Link href="/dashboard" className="text-xs text-gray-500 hover:text-gray-300">
            ← Back to Dashboard
          </Link>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 p-8 overflow-auto">
        {children}
      </main>
    </div>
  )
}
