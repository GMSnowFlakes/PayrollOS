# Settings Module Implementation Plan

> **For agentic workers:** Execute task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the company settings module — company profile, pay schedules, approval workflow configuration, and user management (invite/deactivate users).

**Architecture:** Next.js App Router under `(dashboard)/settings/`, server actions, all admin-gated.

**Tech Stack:** Next.js 14 App Router, TypeScript strict, Prisma ORM, Tailwind CSS

---

## File Structure

```
apps/web/app/(dashboard)/settings/
├── page.tsx                          # Company profile settings
├── pay-schedules/page.tsx            # Pay schedule configuration
├── users/page.tsx                    # User management (invite, roles)
└── approval-workflows/page.tsx       # Approval workflow config

apps/web/lib/actions/settings.ts      # Server actions for settings
```

---

### Task 1: Company Settings Page

- [ ] **Step 1: Create settings server actions**

```ts
// apps/web/lib/actions/settings.ts
'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const updateCompanySchema = z.object({
  name: z.string().min(1, 'Company name required'),
  countryCode: z.string().length(2),
  timezone: z.string().min(1),
  currency: z.string().min(3).max(3),
})

export async function updateCompanySettings(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const roles = ['SUPER_ADMIN', 'COMPANY_ADMIN']
  if (!roles.includes(session.user.role)) throw new Error('Forbidden')

  const data = updateCompanySchema.parse(Object.fromEntries(formData))

  await prisma.company.update({
    where: { id: session.user.companyId },
    data: {
      name: data.name,
      countryCode: data.countryCode,
      timezone: data.timezone,
      currency: data.currency,
    },
  })

  revalidatePath('/settings')
}

export async function inviteUser(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const roles = ['SUPER_ADMIN', 'COMPANY_ADMIN']
  if (!roles.includes(session.user.role)) throw new Error('Forbidden')

  const email = formData.get('email') as string
  const role = formData.get('role') as string

  if (!email || !role) throw new Error('Email and role are required')

  // Check if user already exists
  const existing = await prisma.user.findFirst({
    where: { email, companyId: session.user.companyId },
  })
  if (existing) throw new Error('User with this email already exists in this company')

  // Create user with temporary password (they'll reset it)
  const tempPassword = Math.random().toString(36).slice(-12)
  const { hash } = await import('bcryptjs')
  const hashedPassword = await hash(tempPassword, 12)

  await prisma.user.create({
    data: {
      email,
      hashedPassword,
      role,
      companyId: session.user.companyId,
    },
  })

  revalidatePath('/settings/users')
}

export async function deactivateUser(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const roles = ['SUPER_ADMIN', 'COMPANY_ADMIN']
  if (!roles.includes(session.user.role)) throw new Error('Forbidden')

  const userId = formData.get('userId') as string
  if (!userId) throw new Error('User ID required')

  // Don't allow self-deactivation
  if (userId === session.user.id) throw new Error('Cannot deactivate your own account')

  await prisma.user.update({
    where: { id: userId, companyId: session.user.companyId },
    data: { isActive: false },
  })

  revalidatePath('/settings/users')
}
```

- [ ] **Step 2: Create company settings page**

```tsx
// apps/web/app/(dashboard)/settings/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { updateCompanySettings } from '@/lib/actions/settings'

const TIMEZONES = [
  'Asia/Manila', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
  'Australia/Sydney', 'Australia/Melbourne', 'America/Toronto', 'Europe/London', 'Asia/Singapore',
]

const COUNTRY_CODES = ['PH', 'US', 'AU', 'CA', 'GB', 'SG']
const CURRENCIES = ['PHP', 'USD', 'AUD', 'CAD', 'GBP', 'SGD']

const SETTING_TABS = [
  { href: '/settings', label: 'Company' },
  { href: '/settings/pay-schedules', label: 'Pay Schedules' },
  { href: '/settings/users', label: 'Users' },
  { href: '/settings/approval-workflows', label: 'Approval Workflows' },
]

export default async function SettingsPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const company = await prisma.company.findUnique({
    where: { id: session.user.companyId },
    select: { name: true, countryCode: true, timezone: true, currency: true, compliancePackVersion: true },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Settings</h1>
      </div>

      {/* Tab nav */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex gap-6">
          {SETTING_TABS.map(tab => (
            <Link key={tab.href} href={tab.href}
              className="border-b-2 border-transparent pb-3 text-sm font-medium text-gray-500 hover:text-gray-700 hover:border-gray-300">
              {tab.label}
            </Link>
          ))}
        </nav>
      </div>

      <form action={updateCompanySettings} className="bg-white rounded-lg border border-gray-200 p-6 space-y-5 max-w-lg">
        <h2 className="text-sm font-medium text-gray-700">Company Profile</h2>

        <div>
          <label className="block text-sm font-medium text-gray-700">Company Name *</label>
          <input name="name" required defaultValue={company?.name ?? ''}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Country *</label>
            <select name="countryCode" required defaultValue={company?.countryCode ?? 'PH'}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              {COUNTRY_CODES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Currency *</label>
            <select name="currency" required defaultValue={company?.currency ?? 'PHP'}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Timezone *</label>
          <select name="timezone" required defaultValue={company?.timezone ?? 'Asia/Manila'}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            {TIMEZONES.map(tz => <option key={tz} value={tz}>{tz}</option>)}
          </select>
        </div>

        <div className="pt-2 border-t border-gray-100">
          <p className="text-xs text-gray-500">Compliance Pack Version: <span className="font-medium">{company?.compliancePackVersion ?? 'latest'}</span></p>
        </div>

        <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">
          Save Changes
        </button>
      </form>
    </div>
  )
}
```

---

### Task 2: User Management Page

- [ ] **Step 1: Create users management page**

```tsx
// apps/web/app/(dashboard)/settings/users/page.tsx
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
    select: { id: true, email: true, role: true, isActive: true, createdAt: true },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Settings</h1>
      </div>

      {/* Tab nav */}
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

      {/* Invite user */}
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
              {ROLES.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
            </select>
          </div>
        </div>
        <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">
          Invite User
        </button>
      </form>

      {/* Users list */}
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
            {users.map(user => (
              <tr key={user.id}>
                <td className="px-6 py-4 text-sm text-gray-900">{user.email}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{user.role.replace('_', ' ')}</td>
                <td className="px-6 py-4">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${user.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {user.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-400">{new Date(user.createdAt).toLocaleDateString()}</td>
                <td className="px-6 py-4 text-right">
                  {user.id !== session.user.id && user.isActive && (
                    <form action={deactivateUser}>
                      <input type="hidden" name="userId" value={user.id} />
                      <button type="submit" className="text-xs text-red-600 hover:text-red-800">Deactivate</button>
                    </form>
                  )}
                  {user.id === session.user.id && <span className="text-xs text-gray-400">You</span>}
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

---

### Task 3: Approval Workflows Config Page

- [ ] **Step 1: Create approval workflows page**

```tsx
// apps/web/app/(dashboard)/settings/approval-workflows/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import Link from 'next/link'

const SETTING_TABS = [
  { href: '/settings', label: 'Company' },
  { href: '/settings/pay-schedules', label: 'Pay Schedules' },
  { href: '/settings/users', label: 'Users' },
  { href: '/settings/approval-workflows', label: 'Approval Workflows' },
]

const WORKFLOW_TYPES = [
  { type: 'PAYROLL', label: 'Payroll Approval', description: 'Who approves payroll runs before finalization' },
  { type: 'LEAVE', label: 'Leave Requests', description: 'Who approves employee leave requests' },
  { type: 'EXPENSE', label: 'Expense Claims', description: 'Who approves expense reimbursements' },
  { type: 'SALARY_CHANGE', label: 'Salary Changes', description: 'Who approves compensation updates' },
]

export default async function ApprovalWorkflowsPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const workflows = await prisma.approvalWorkflow.findMany({
    where: { companyId: session.user.companyId },
  })

  const workflowsByType = new Map(workflows.map(w => [w.type, w]))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Settings</h1>
      </div>

      {/* Tab nav */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex gap-6">
          {SETTING_TABS.map(tab => (
            <Link key={tab.href} href={tab.href}
              className={`border-b-2 pb-3 text-sm font-medium ${tab.href === '/settings/approval-workflows' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
              {tab.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="space-y-4 max-w-2xl">
        {WORKFLOW_TYPES.map(wf => {
          const existing = workflowsByType.get(wf.type)
          const steps = (existing?.steps as any[]) ?? []
          return (
            <div key={wf.type} className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-medium text-gray-900">{wf.label}</h3>
                  <p className="text-xs text-gray-500 mt-0.5">{wf.description}</p>
                </div>
                {steps.length > 0 ? (
                  <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">{steps.length} step{steps.length > 1 ? 's' : ''}</span>
                ) : (
                  <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded">Not configured</span>
                )}
              </div>
              {steps.length > 0 && (
                <div className="mt-3 space-y-1">
                  {steps.map((step: any, i: number) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-gray-600">
                      <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-medium">{i + 1}</span>
                      {step.role ?? step.label ?? 'Approver'}
                    </div>
                  ))}
                </div>
              )}
              <button className="mt-3 text-xs text-blue-600 hover:text-blue-800">
                {steps.length > 0 ? 'Edit workflow' : '+ Configure'}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
```

---

### Task 4: Pay Schedules Page

- [ ] **Step 1: Create pay schedules page**

```tsx
// apps/web/app/(dashboard)/settings/pay-schedules/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import Link from 'next/link'

const SETTING_TABS = [
  { href: '/settings', label: 'Company' },
  { href: '/settings/pay-schedules', label: 'Pay Schedules' },
  { href: '/settings/users', label: 'Users' },
  { href: '/settings/approval-workflows', label: 'Approval Workflows' },
]

export default async function PaySchedulesPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  // Get recent payroll periods to show schedule pattern
  const periods = await prisma.payrollPeriod.findMany({
    where: { companyId: session.user.companyId },
    orderBy: { startDate: 'desc' },
    take: 6,
  })

  const frequencies = [...new Set(periods.map(p => p.frequency))]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Settings</h1>
      </div>

      <div className="border-b border-gray-200">
        <nav className="-mb-px flex gap-6">
          {SETTING_TABS.map(tab => (
            <Link key={tab.href} href={tab.href}
              className={`border-b-2 pb-3 text-sm font-medium ${tab.href === '/settings/pay-schedules' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
              {tab.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6 max-w-lg space-y-4">
        <h2 className="text-sm font-medium text-gray-700">Active Pay Schedules</h2>

        {frequencies.length > 0 ? (
          <div className="space-y-2">
            {frequencies.map(freq => (
              <div key={freq} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-gray-900">{freq.replace('_', '-')}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {periods.filter(p => p.frequency === freq).length} periods completed
                  </p>
                </div>
                <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">Active</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500">No pay schedules yet. Pay schedules are created automatically when you run payroll.</p>
        )}

        <div className="pt-3 border-t border-gray-100">
          <p className="text-xs text-gray-400">
            Pay schedules are determined by the frequency selected when initiating a payroll run.
          </p>
        </div>
      </div>

      {periods.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-6 py-3 border-b border-gray-200 bg-gray-50">
            <p className="text-sm font-medium text-gray-700">Recent Pay Periods</p>
          </div>
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Period</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Frequency</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {periods.map(period => (
                <tr key={period.id}>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {new Date(period.startDate).toLocaleDateString()} – {new Date(period.endDate).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">{period.frequency?.replace('_', '-')}</td>
                  <td className="px-6 py-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      period.status === 'LOCKED' ? 'bg-yellow-100 text-yellow-700' :
                      period.status === 'CLOSED' ? 'bg-green-100 text-green-700' :
                      'bg-gray-100 text-gray-600'
                    }`}>{period.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
```

---

### Task 5: Commit

- [ ] **Step 1: Commit all settings files**

```bash
git add apps/web/app/\(dashboard\)/settings apps/web/lib/actions/settings.ts
git commit -m "feat: add settings module with company profile, user management, pay schedules, and approval workflow config"
```
