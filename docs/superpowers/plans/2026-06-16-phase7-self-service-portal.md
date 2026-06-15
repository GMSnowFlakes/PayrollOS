# Self-Service Portal Implementation Plan

> **For agentic workers:** Execute task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the employee self-service portal — view payslips, download payslips, view leave balances, update personal profile, and submit expense claims.

**Architecture:** Next.js App Router pages under `(dashboard)/self-service/`, scoped to the logged-in employee's own data only.

**Tech Stack:** Next.js 14 App Router, TypeScript strict, Prisma ORM, Tailwind CSS

---

## File Structure

```
apps/web/app/(dashboard)/self-service/
├── page.tsx                          # Self-service dashboard (personal overview)
├── payslips/page.tsx                 # Payslip history list
├── payslips/[entryId]/page.tsx       # Individual payslip detail
├── profile/page.tsx                  # Update personal profile
└── expenses/page.tsx                 # Submit expense claim

apps/web/components/self-service/
├── payslip-card.tsx                  # Individual payslip card
├── expense-form.tsx                  # Expense claim form
└── profile-update-form.tsx           # Profile update form

apps/web/lib/actions/self-service.ts  # Server actions for self-service
```

---

### Task 1: Self-Service Dashboard

- [ ] **Step 1: Create self-service dashboard**

```tsx
// apps/web/app/(dashboard)/self-service/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function SelfServicePage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const employee = await prisma.employee.findFirst({
    where: { userId: session.user.id, companyId: session.user.companyId },
    include: {
      profile: true,
      compensationHistory: { orderBy: { effectiveDate: 'desc' }, take: 1 },
      leaveBalances: { include: { leaveType: true } },
      payrollEntries: {
        orderBy: { createdAt: 'desc' },
        take: 3,
        include: {
          payrollRun: {
            include: { payrollPeriod: { select: { startDate: true, endDate: true } } },
          },
        },
      },
    },
  })

  const currentComp = employee?.compensationHistory[0]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">
          Hello, {employee?.profile?.firstName ?? session.user.email?.split('@')[0]} 👋
        </h1>
        <p className="mt-1 text-sm text-gray-500">Your personal workspace</p>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-3 gap-6">
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <p className="text-sm text-gray-500">Current Salary</p>
          <p className="mt-1 text-2xl font-bold text-gray-900">
            {currentComp ? `${currentComp.currency} ${Number(currentComp.baseSalary).toLocaleString()}` : '—'}
          </p>
          <p className="text-xs text-gray-400 mt-1">{currentComp?.payFrequency?.replace('_', '-') ?? ''}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <p className="text-sm text-gray-500">Leave Balances</p>
          <div className="mt-2 space-y-1">
            {employee?.leaveBalances.slice(0, 3).map(lb => (
              <div key={lb.id} className="flex justify-between text-sm">
                <span className="text-gray-600">{lb.leaveType.name}</span>
                <span className="font-medium">{lb.balance} days</span>
              </div>
            )) ?? <p className="text-sm text-gray-400">No balances</p>}
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <p className="text-sm text-gray-500">Recent Payslips</p>
          <div className="mt-2 space-y-1">
            {employee?.payrollEntries.slice(0, 3).map(entry => (
              <Link key={entry.id} href={`/self-service/payslips/${entry.id}`} className="flex justify-between text-sm hover:text-blue-600">
                <span className="text-gray-600">
                  {new Date(entry.payrollRun.payrollPeriod.endDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                </span>
                <span className="font-medium">{entry.currency} {Number(entry.netPay).toLocaleString()}</span>
              </Link>
            )) ?? <p className="text-sm text-gray-400">No payslips yet</p>}
          </div>
        </div>
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { href: '/self-service/payslips', label: 'View Payslips', icon: '📄' },
          { href: '/leave/request', label: 'Request Leave', icon: '🌴' },
          { href: '/self-service/profile', label: 'Update Profile', icon: '👤' },
          { href: '/self-service/expenses', label: 'Submit Expense', icon: '💸' },
        ].map(link => (
          <Link key={link.href} href={link.href}
            className="bg-white rounded-lg border border-gray-200 p-5 text-center hover:border-blue-300 hover:shadow-sm transition-all">
            <span className="text-2xl">{link.icon}</span>
            <p className="mt-2 text-sm font-medium text-gray-700">{link.label}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}
```

---

### Task 2: Payslips List + Detail

- [ ] **Step 1: Create payslip card**

```tsx
// apps/web/components/self-service/payslip-card.tsx
import Link from 'next/link'

type PayrollEntry = {
  id: string
  grossPay: string | number
  netPay: string | number
  currency: string
  payrollRun: {
    status: string
    payrollPeriod: { startDate: Date; endDate: Date }
  }
}

export function PayslipCard({ entry }: { entry: PayrollEntry }) {
  const period = entry.payrollRun.payrollPeriod
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-5 flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-gray-900">
          {new Date(period.startDate).toLocaleDateString()} – {new Date(period.endDate).toLocaleDateString()}
        </p>
        <p className="text-xs text-gray-500 mt-0.5">
          Gross: {entry.currency} {Number(entry.grossPay).toLocaleString()} •
          Net: {entry.currency} {Number(entry.netPay).toLocaleString()}
        </p>
      </div>
      <Link href={`/self-service/payslips/${entry.id}`}
        className="text-sm text-blue-600 hover:text-blue-800 font-medium">
        View →
      </Link>
    </div>
  )
}
```

- [ ] **Step 2: Payslips list page**

```tsx
// apps/web/app/(dashboard)/self-service/payslips/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import { PayslipCard } from '@/components/self-service/payslip-card'

export default async function PayslipsPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const employee = await prisma.employee.findFirst({
    where: { userId: session.user.id, companyId: session.user.companyId },
  })

  if (!employee) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No employee record linked to your account.</p>
      </div>
    )
  }

  const entries = await prisma.payrollEntry.findMany({
    where: { employeeId: employee.id },
    include: {
      payrollRun: {
        include: { payrollPeriod: { select: { startDate: true, endDate: true } } },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-900">My Payslips</h1>
      {entries.length > 0 ? (
        <div className="space-y-3">
          {entries.map(entry => <PayslipCard key={entry.id} entry={entry as any} />)}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-lg border border-dashed border-gray-300">
          <p className="text-gray-500">No payslips yet.</p>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 3: Payslip detail page**

```tsx
// apps/web/app/(dashboard)/self-service/payslips/[entryId]/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect, notFound } from 'next/navigation'

export default async function PayslipDetailPage({ params }: { params: { entryId: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const employee = await prisma.employee.findFirst({
    where: { userId: session.user.id, companyId: session.user.companyId },
  })
  if (!employee) notFound()

  const entry = await prisma.payrollEntry.findFirst({
    where: { id: params.entryId, employeeId: employee.id },
    include: {
      payrollRun: { include: { payrollPeriod: true } },
      lineItems: true,
      contributions: true,
      taxComputation: true,
    },
  })

  if (!entry) notFound()

  const period = entry.payrollRun.payrollPeriod
  const earnings = entry.lineItems.filter((li: any) => li.direction === 'ADDITION')
  const deductions = entry.lineItems.filter((li: any) => li.direction === 'DEDUCTION')

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">Payslip</h1>
        <span className="text-sm text-gray-500">
          {new Date(period.startDate).toLocaleDateString()} – {new Date(period.endDate).toLocaleDateString()}
        </span>
      </div>

      {/* Earnings */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="px-6 py-3 bg-gray-50 border-b border-gray-200">
          <p className="text-sm font-medium text-gray-700">Earnings</p>
        </div>
        <table className="min-w-full divide-y divide-gray-100">
          <tbody>
            {earnings.map((item: any) => (
              <tr key={item.id}>
                <td className="px-6 py-3 text-sm text-gray-700">{item.label}</td>
                <td className="px-6 py-3 text-sm text-right text-gray-900">{entry.currency} {Number(item.amount).toLocaleString()}</td>
              </tr>
            ))}
            <tr className="bg-gray-50 font-medium">
              <td className="px-6 py-3 text-sm text-gray-900">Gross Pay</td>
              <td className="px-6 py-3 text-sm text-right text-gray-900">{entry.currency} {Number(entry.grossPay).toLocaleString()}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Deductions */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="px-6 py-3 bg-gray-50 border-b border-gray-200">
          <p className="text-sm font-medium text-gray-700">Deductions</p>
        </div>
        <table className="min-w-full divide-y divide-gray-100">
          <tbody>
            {entry.contributions.map((c: any) => (
              <tr key={c.id}>
                <td className="px-6 py-3 text-sm text-gray-700">{c.contributionType}</td>
                <td className="px-6 py-3 text-sm text-right text-red-600">-{entry.currency} {Number(c.employeeShare).toLocaleString()}</td>
              </tr>
            ))}
            {entry.taxComputation && (
              <tr>
                <td className="px-6 py-3 text-sm text-gray-700">Withholding Tax</td>
                <td className="px-6 py-3 text-sm text-right text-red-600">-{entry.currency} {Number((entry.taxComputation as any).taxWithheld).toLocaleString()}</td>
              </tr>
            )}
            {deductions.map((item: any) => (
              <tr key={item.id}>
                <td className="px-6 py-3 text-sm text-gray-700">{item.label}</td>
                <td className="px-6 py-3 text-sm text-right text-red-600">-{entry.currency} {Number(item.amount).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Net Pay */}
      <div className="bg-blue-600 rounded-lg p-6 text-white">
        <p className="text-sm opacity-80">Net Pay</p>
        <p className="text-4xl font-bold mt-1">{entry.currency} {Number(entry.netPay).toLocaleString()}</p>
      </div>
    </div>
  )
}
```

---

### Task 3: Profile Update

- [ ] **Step 1: Profile update server action**

```ts
// apps/web/lib/actions/self-service.ts
'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const updateProfileSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().optional(),
  address: z.string().optional(),
})

export async function updateProfile(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const data = updateProfileSchema.parse(Object.fromEntries(formData))

  const employee = await prisma.employee.findFirst({
    where: { userId: session.user.id, companyId: session.user.companyId },
  })
  if (!employee) throw new Error('Employee not found')

  await prisma.employeeProfile.upsert({
    where: { employeeId: employee.id },
    create: {
      employeeId: employee.id,
      firstName: data.firstName,
      lastName: data.lastName,
    },
    update: {
      firstName: data.firstName,
      lastName: data.lastName,
    },
  })

  revalidatePath('/self-service/profile')
}

const submitExpenseSchema = z.object({
  category: z.string().min(1),
  amount: z.string().min(1),
  currency: z.string().min(1),
  description: z.string().min(1),
})

export async function submitExpenseClaim(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const data = submitExpenseSchema.parse(Object.fromEntries(formData))

  const employee = await prisma.employee.findFirst({
    where: { userId: session.user.id, companyId: session.user.companyId },
  })
  if (!employee) throw new Error('Employee not found')

  await prisma.expenseClaim.create({
    data: {
      employeeId: employee.id,
      category: data.category,
      amount: parseFloat(data.amount),
      currency: data.currency,
      description: data.description,
      status: 'PENDING',
    },
  })

  revalidatePath('/self-service/expenses')
}
```

- [ ] **Step 2: Profile page**

```tsx
// apps/web/app/(dashboard)/self-service/profile/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import { updateProfile } from '@/lib/actions/self-service'

export default async function ProfilePage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const employee = await prisma.employee.findFirst({
    where: { userId: session.user.id, companyId: session.user.companyId },
    include: { profile: true },
  })

  return (
    <div className="max-w-lg space-y-6">
      <h1 className="text-2xl font-semibold text-gray-900">Update Profile</h1>

      <form action={updateProfile} className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">First Name *</label>
            <input name="firstName" required defaultValue={employee?.profile?.firstName ?? ''}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Last Name *</label>
            <input name="lastName" required defaultValue={employee?.profile?.lastName ?? ''}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
        </div>
        <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">
          Save Changes
        </button>
      </form>
    </div>
  )
}
```

- [ ] **Step 3: Expense claim page**

```tsx
// apps/web/app/(dashboard)/self-service/expenses/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import { submitExpenseClaim } from '@/lib/actions/self-service'

const EXPENSE_CATEGORIES = ['Travel', 'Meals', 'Equipment', 'Software', 'Training', 'Communication', 'Other']

export default async function ExpensesPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const employee = await prisma.employee.findFirst({
    where: { userId: session.user.id, companyId: session.user.companyId },
    include: { expenseClaims: { orderBy: { createdAt: 'desc' }, take: 20 } },
  })

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-900">Expense Claims</h1>

      <form action={submitExpenseClaim} className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <h2 className="text-sm font-medium text-gray-700">Submit New Claim</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600">Category *</label>
            <select name="category" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm">
              {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">Amount *</label>
            <input name="amount" type="number" step="0.01" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">Currency *</label>
            <select name="currency" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm">
              {['PHP','USD','AUD','CAD','GBP','SGD'].map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">Description *</label>
            <input name="description" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
        </div>
        <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">Submit Claim</button>
      </form>

      {/* Claims list */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {employee?.expenseClaims.map(claim => (
              <tr key={claim.id}>
                <td className="px-6 py-4 text-sm text-gray-900">{claim.category}</td>
                <td className="px-6 py-4 text-sm text-gray-900">{claim.currency} {Number(claim.amount).toLocaleString()}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{claim.description}</td>
                <td className="px-6 py-4">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    claim.status === 'APPROVED' ? 'bg-green-100 text-green-700' :
                    claim.status === 'REJECTED' ? 'bg-red-100 text-red-700' :
                    'bg-yellow-100 text-yellow-700'
                  }`}>{claim.status}</span>
                </td>
              </tr>
            ))}
            {!employee?.expenseClaims.length && (
              <tr><td colSpan={4} className="px-6 py-8 text-center text-sm text-gray-500">No expense claims yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
```

---

### Task 4: Commit

- [ ] **Step 1: Commit all self-service files**

```bash
git add apps/web/app/\(dashboard\)/self-service apps/web/components/self-service apps/web/lib/actions/self-service.ts
git commit -m "feat: add self-service portal with payslip view, profile update, and expense claims"
```
