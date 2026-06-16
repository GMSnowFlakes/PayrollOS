# Phase 14: Admin Panel (Platform & Reseller)

> **For agentic workers:** Execute task-by-task.

**Goal:** Build the platform admin panel (`/admin`) for SUPER_ADMIN and reseller portal (`/reseller`) for RESELLER_ADMIN — company management, user counts, platform health, and reseller company listing.

**Architecture:** Next.js App Router with route group `(admin)` separate from `(dashboard)`. Server components with Prisma aggregations.

**Tech Stack:** Next.js 14, TypeScript strict, Prisma, Tailwind CSS

---

## File Structure

```
apps/web/app/(admin)/
├── layout.tsx                    # Admin layout with sidebar
├── admin/page.tsx                # Platform health overview
├── admin/companies/page.tsx      # All companies list
├── admin/users/page.tsx          # All users list
└── reseller/page.tsx             # Reseller portal

apps/web/components/admin/
├── stat-card.tsx                 # Metric card
└── company-row.tsx               # Company table row
```

---

### Task 1: Admin Layout

```tsx
// apps/web/app/(admin)/layout.tsx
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
```

### Task 2: Stat Card Component

```tsx
// apps/web/components/admin/stat-card.tsx
interface StatCardProps {
  label: string
  value: number | string
  subLabel?: string
  color?: 'blue' | 'green' | 'yellow' | 'red' | 'purple'
}

const colorMap = {
  blue: 'bg-blue-500/10 text-blue-400',
  green: 'bg-green-500/10 text-green-400',
  yellow: 'bg-yellow-500/10 text-yellow-400',
  red: 'bg-red-500/10 text-red-400',
  purple: 'bg-purple-500/10 text-purple-400',
}

export function StatCard({ label, value, subLabel, color = 'blue' }: StatCardProps) {
  return (
    <div className="bg-gray-800 rounded-xl p-5">
      <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">{label}</p>
      <p className={`text-3xl font-bold mt-2 ${colorMap[color].split(' ')[1]}`}>{value}</p>
      {subLabel && <p className="text-xs text-gray-500 mt-1">{subLabel}</p>}
    </div>
  )
}
```

### Task 3: Platform Admin Overview

```tsx
// apps/web/app/(admin)/admin/page.tsx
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
```

### Task 4: Admin Companies Page

```tsx
// apps/web/app/(admin)/admin/companies/page.tsx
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
```

### Task 5: Admin Users Page

```tsx
// apps/web/app/(admin)/admin/users/page.tsx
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
```

### Task 6: Reseller Portal

```tsx
// apps/web/app/(admin)/reseller/page.tsx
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
```

### Task 7: Commit

```bash
git add apps/web/app/(admin) apps/web/components/admin
git commit -m "feat: add platform admin panel and reseller portal with company/user management"
```
