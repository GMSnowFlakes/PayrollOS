# Employee Management Module Implementation Plan

> **For agentic workers:** Execute task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete employee management module — CRUD for employee profiles, compensation history, bank accounts, government IDs, and lifecycle status management.

**Architecture:** Next.js App Router pages under `(dashboard)/employees/`, server actions for mutations, Prisma for data access, all scoped to `company_id` from session.

**Tech Stack:** Next.js 14 App Router, TypeScript strict, Prisma ORM, shadcn/ui, React Hook Form + Zod, Tailwind CSS

---

## File Structure

```
apps/web/app/(dashboard)/employees/
├── page.tsx                          # Employee list with search/filter
├── new/page.tsx                      # Create employee form
├── [id]/
│   ├── page.tsx                      # Employee detail/overview
│   ├── profile/page.tsx              # Personal profile edit
│   ├── compensation/page.tsx         # Compensation history
│   ├── bank-accounts/page.tsx        # Bank account management
│   ├── government-ids/page.tsx       # Government IDs
│   └── documents/page.tsx            # Employee documents

apps/web/components/employees/
├── employee-table.tsx                # Sortable/filterable data table
├── employee-form.tsx                 # Create/edit employee form
├── profile-form.tsx                  # Personal details form
├── compensation-form.tsx             # Add compensation record form
├── bank-account-form.tsx             # Bank account form
├── government-id-form.tsx            # Government ID form
├── employee-status-badge.tsx         # ACTIVE/INACTIVE/TERMINATED badge
└── employee-avatar.tsx               # Initials-based avatar

apps/web/lib/actions/
├── employees.ts                      # Server actions: createEmployee, updateEmployee, etc.
├── compensation.ts                   # Server actions: addCompensation, updateCompensation
├── bank-accounts.ts                  # Server actions: addBankAccount, setPrimary
└── government-ids.ts                 # Server actions: addGovernmentId, updateGovernmentId

apps/web/lib/validations/
├── employee.ts                       # Zod schemas for employee forms
└── compensation.ts                   # Zod schemas for compensation forms
```

---

### Task 1: Employee List Page + Data Table

**Files:**
- Create: `apps/web/app/(dashboard)/employees/page.tsx`
- Create: `apps/web/components/employees/employee-table.tsx`
- Create: `apps/web/components/employees/employee-status-badge.tsx`

- [ ] **Step 1: Create employee status badge component**

```tsx
// apps/web/components/employees/employee-status-badge.tsx
'use client'

type Status = 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE' | 'TERMINATED'

const STATUS_STYLES: Record<Status, string> = {
  ACTIVE: 'bg-green-100 text-green-800',
  INACTIVE: 'bg-gray-100 text-gray-600',
  ON_LEAVE: 'bg-yellow-100 text-yellow-800',
  TERMINATED: 'bg-red-100 text-red-800',
}

export function EmployeeStatusBadge({ status }: { status: Status }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_STYLES[status]}`}>
      {status.replace('_', ' ')}
    </span>
  )
}
```

- [ ] **Step 2: Create employee data table**

```tsx
// apps/web/components/employees/employee-table.tsx
'use client'

import Link from 'next/link'
import { EmployeeStatusBadge } from './employee-status-badge'

type Employee = {
  id: string
  employeeNumber: string
  status: 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE' | 'TERMINATED'
  hireDate: Date
  profile: { firstName: string; lastName: string } | null
}

export function EmployeeTable({ employees }: { employees: Employee[] }) {
  return (
    <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 rounded-lg">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Employee</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hire Date</th>
            <th className="relative px-6 py-3"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {employees.map((emp) => (
            <tr key={emp.id} className="hover:bg-gray-50">
              <td className="px-6 py-4 whitespace-nowrap">
                <div className="flex items-center">
                  <div className="h-10 w-10 rounded-full bg-slate-700 flex items-center justify-center text-white text-sm font-medium">
                    {emp.profile ? `${emp.profile.firstName[0]}${emp.profile.lastName[0]}` : '??'}
                  </div>
                  <div className="ml-4">
                    <div className="text-sm font-medium text-gray-900">
                      {emp.profile ? `${emp.profile.firstName} ${emp.profile.lastName}` : 'Unknown'}
                    </div>
                  </div>
                </div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{emp.employeeNumber}</td>
              <td className="px-6 py-4 whitespace-nowrap">
                <EmployeeStatusBadge status={emp.status} />
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {new Date(emp.hireDate).toLocaleDateString()}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                <Link href={`/employees/${emp.id}`} className="text-blue-600 hover:text-blue-900">View</Link>
              </td>
            </tr>
          ))}
          {employees.length === 0 && (
            <tr>
              <td colSpan={5} className="px-6 py-12 text-center text-sm text-gray-500">
                No employees found. <Link href="/employees/new" className="text-blue-600">Add your first employee</Link>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
```

- [ ] **Step 3: Create employee list page**

```tsx
// apps/web/app/(dashboard)/employees/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { EmployeeTable } from '@/components/employees/employee-table'

export default async function EmployeesPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const employees = await prisma.employee.findMany({
    where: {
      companyId: session.user.companyId,
      deletedAt: null,
    },
    include: {
      profile: {
        select: { firstName: true, lastName: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Employees</h1>
          <p className="mt-1 text-sm text-gray-500">{employees.length} total employees</p>
        </div>
        <Link
          href="/employees/new"
          className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
        >
          + Add Employee
        </Link>
      </div>
      <EmployeeTable employees={employees} />
    </div>
  )
}
```

---

### Task 2: Create Employee Server Actions

**Files:**
- Create: `apps/web/lib/validations/employee.ts`
- Create: `apps/web/lib/actions/employees.ts`

- [ ] **Step 1: Create Zod validation schemas**

```ts
// apps/web/lib/validations/employee.ts
import { z } from 'zod'

export const createEmployeeSchema = z.object({
  employeeNumber: z.string().min(1, 'Employee number is required'),
  hireDate: z.string().min(1, 'Hire date is required'),
  status: z.enum(['ACTIVE', 'INACTIVE', 'ON_LEAVE']).default('ACTIVE'),
  // Profile
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  dateOfBirth: z.string().optional(),
  nationality: z.string().optional(),
  // Compensation
  baseSalary: z.string().min(1, 'Base salary is required'),
  currency: z.string().min(1, 'Currency is required'),
  payFrequency: z.enum(['WEEKLY', 'BI_WEEKLY', 'SEMI_MONTHLY', 'MONTHLY']),
})

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>

export const updateEmployeeStatusSchema = z.object({
  employeeId: z.string().uuid(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'ON_LEAVE', 'TERMINATED']),
  terminationDate: z.string().optional(),
})
```

- [ ] **Step 2: Create employee server actions**

```ts
// apps/web/lib/actions/employees.ts
'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { revalidatePath } from 'next/cache'
import { createEmployeeSchema, updateEmployeeStatusSchema } from '@/lib/validations/employee'
import { redirect } from 'next/navigation'

export async function createEmployee(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const raw = Object.fromEntries(formData)
  const data = createEmployeeSchema.parse(raw)

  const employee = await prisma.$transaction(async (tx) => {
    const emp = await tx.employee.create({
      data: {
        companyId: session.user.companyId,
        employeeNumber: data.employeeNumber,
        hireDate: new Date(data.hireDate),
        status: data.status,
      },
    })

    await tx.employeeProfile.create({
      data: {
        employeeId: emp.id,
        firstName: data.firstName,
        lastName: data.lastName,
        dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
        nationality: data.nationality ?? null,
      },
    })

    await tx.compensationHistory.create({
      data: {
        employeeId: emp.id,
        effectiveDate: new Date(data.hireDate),
        baseSalary: parseFloat(data.baseSalary),
        currency: data.currency,
        payFrequency: data.payFrequency,
      },
    })

    return emp
  })

  revalidatePath('/employees')
  redirect(`/employees/${employee.id}`)
}

export async function updateEmployeeStatus(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const data = updateEmployeeStatusSchema.parse(Object.fromEntries(formData))

  // Verify employee belongs to this company
  const employee = await prisma.employee.findFirst({
    where: { id: data.employeeId, companyId: session.user.companyId },
  })
  if (!employee) throw new Error('Employee not found')

  await prisma.employee.update({
    where: { id: data.employeeId },
    data: {
      status: data.status,
      terminationDate: data.terminationDate ? new Date(data.terminationDate) : undefined,
    },
  })

  revalidatePath(`/employees/${data.employeeId}`)
}
```

---

### Task 3: Create Employee Form

**Files:**
- Create: `apps/web/app/(dashboard)/employees/new/page.tsx`
- Create: `apps/web/components/employees/employee-form.tsx`

- [ ] **Step 1: Create the employee form component**

```tsx
// apps/web/components/employees/employee-form.tsx
'use client'

import { useActionState } from 'react'
import { createEmployee } from '@/lib/actions/employees'

const CURRENCIES = ['PHP', 'USD', 'AUD', 'CAD', 'GBP', 'SGD']
const PAY_FREQUENCIES = ['WEEKLY', 'BI_WEEKLY', 'SEMI_MONTHLY', 'MONTHLY']

export function EmployeeForm() {
  const [error, formAction, isPending] = useActionState(
    async (_: unknown, formData: FormData) => {
      try {
        await createEmployee(formData)
        return null
      } catch (e) {
        return e instanceof Error ? e.message : 'An error occurred'
      }
    },
    null
  )

  return (
    <form action={formAction} className="space-y-8">
      {error && (
        <div className="rounded-md bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}

      {/* Basic Info */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <h2 className="text-lg font-medium text-gray-900">Basic Information</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">First Name *</label>
            <input name="firstName" required className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Last Name *</label>
            <input name="lastName" required className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Employee Number *</label>
            <input name="employeeNumber" required placeholder="EMP-001" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Hire Date *</label>
            <input name="hireDate" type="date" required className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Date of Birth</label>
            <input name="dateOfBirth" type="date" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Nationality</label>
            <input name="nationality" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
        </div>
      </div>

      {/* Compensation */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <h2 className="text-lg font-medium text-gray-900">Compensation</h2>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Base Salary *</label>
            <input name="baseSalary" type="number" step="0.01" required className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Currency *</label>
            <select name="currency" required className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Pay Frequency *</label>
            <select name="payFrequency" required className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              {PAY_FREQUENCIES.map(f => <option key={f} value={f}>{f.replace('_', '-')}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <a href="/employees" className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</a>
        <button type="submit" disabled={isPending} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50">
          {isPending ? 'Creating...' : 'Create Employee'}
        </button>
      </div>
    </form>
  )
}
```

- [ ] **Step 2: Create new employee page**

```tsx
// apps/web/app/(dashboard)/employees/new/page.tsx
import { EmployeeForm } from '@/components/employees/employee-form'

export default function NewEmployeePage() {
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Add Employee</h1>
        <p className="mt-1 text-sm text-gray-500">Create a new employee profile</p>
      </div>
      <EmployeeForm />
    </div>
  )
}
```

---

### Task 4: Employee Detail Page

**Files:**
- Create: `apps/web/app/(dashboard)/employees/[id]/page.tsx`

- [ ] **Step 1: Create employee detail overview page**

```tsx
// apps/web/app/(dashboard)/employees/[id]/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { EmployeeStatusBadge } from '@/components/employees/employee-status-badge'

const TABS = [
  { href: '', label: 'Overview' },
  { href: '/profile', label: 'Profile' },
  { href: '/compensation', label: 'Compensation' },
  { href: '/bank-accounts', label: 'Bank Accounts' },
  { href: '/government-ids', label: 'Gov IDs' },
  { href: '/documents', label: 'Documents' },
]

export default async function EmployeeDetailPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const employee = await prisma.employee.findFirst({
    where: { id: params.id, companyId: session.user.companyId, deletedAt: null },
    include: {
      profile: true,
      compensationHistory: { orderBy: { effectiveDate: 'desc' }, take: 1 },
      bankAccounts: { where: { isPrimary: true } },
      governmentIds: true,
    },
  })

  if (!employee) notFound()

  const currentComp = employee.compensationHistory[0]
  const fullName = employee.profile
    ? `${employee.profile.firstName} ${employee.profile.lastName}`
    : 'Unknown Employee'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-full bg-slate-700 flex items-center justify-center text-white text-xl font-semibold">
            {employee.profile ? `${employee.profile.firstName[0]}${employee.profile.lastName[0]}` : '??'}
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">{fullName}</h1>
            <p className="text-sm text-gray-500">#{employee.employeeNumber}</p>
          </div>
          <EmployeeStatusBadge status={employee.status as any} />
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex gap-6">
          {TABS.map(tab => (
            <Link
              key={tab.href}
              href={`/employees/${params.id}${tab.href}`}
              className="border-b-2 border-transparent pb-3 text-sm font-medium text-gray-500 hover:text-gray-700 hover:border-gray-300"
            >
              {tab.label}
            </Link>
          ))}
        </nav>
      </div>

      {/* Overview cards */}
      <div className="grid grid-cols-3 gap-6">
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <p className="text-sm text-gray-500">Current Salary</p>
          <p className="mt-1 text-2xl font-semibold text-gray-900">
            {currentComp ? `${currentComp.currency} ${Number(currentComp.baseSalary).toLocaleString()}` : '—'}
          </p>
          <p className="text-xs text-gray-400 mt-1">{currentComp?.payFrequency?.replace('_', '-') ?? ''}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <p className="text-sm text-gray-500">Hire Date</p>
          <p className="mt-1 text-2xl font-semibold text-gray-900">
            {new Date(employee.hireDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <p className="text-sm text-gray-500">Government IDs</p>
          <p className="mt-1 text-2xl font-semibold text-gray-900">{employee.governmentIds.length}</p>
        </div>
      </div>
    </div>
  )
}
```

---

### Task 5: Compensation History Page

**Files:**
- Create: `apps/web/app/(dashboard)/employees/[id]/compensation/page.tsx`
- Create: `apps/web/lib/actions/compensation.ts`

- [ ] **Step 1: Create compensation server action**

```ts
// apps/web/lib/actions/compensation.ts
'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const addCompensationSchema = z.object({
  employeeId: z.string().uuid(),
  effectiveDate: z.string().min(1),
  baseSalary: z.string().min(1),
  currency: z.string().min(1),
  payFrequency: z.enum(['WEEKLY', 'BI_WEEKLY', 'SEMI_MONTHLY', 'MONTHLY']),
})

export async function addCompensation(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const data = addCompensationSchema.parse(Object.fromEntries(formData))

  // Verify employee belongs to company
  const employee = await prisma.employee.findFirst({
    where: { id: data.employeeId, companyId: session.user.companyId },
  })
  if (!employee) throw new Error('Employee not found')

  await prisma.compensationHistory.create({
    data: {
      employeeId: data.employeeId,
      effectiveDate: new Date(data.effectiveDate),
      baseSalary: parseFloat(data.baseSalary),
      currency: data.currency,
      payFrequency: data.payFrequency,
    },
  })

  revalidatePath(`/employees/${data.employeeId}/compensation`)
}
```

- [ ] **Step 2: Create compensation page**

```tsx
// apps/web/app/(dashboard)/employees/[id]/compensation/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect, notFound } from 'next/navigation'
import { addCompensation } from '@/lib/actions/compensation'

export default async function CompensationPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const employee = await prisma.employee.findFirst({
    where: { id: params.id, companyId: session.user.companyId, deletedAt: null },
    include: {
      profile: { select: { firstName: true, lastName: true } },
      compensationHistory: { orderBy: { effectiveDate: 'desc' } },
    },
  })

  if (!employee) notFound()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium text-gray-900">Compensation History</h2>
      </div>

      {/* Add new compensation form */}
      <form action={addCompensation} className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <h3 className="text-sm font-medium text-gray-700">Add Compensation Record</h3>
        <input type="hidden" name="employeeId" value={params.id} />
        <div className="grid grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600">Effective Date *</label>
            <input name="effectiveDate" type="date" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">Base Salary *</label>
            <input name="baseSalary" type="number" step="0.01" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">Currency *</label>
            <select name="currency" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm">
              {['PHP','USD','AUD','CAD','GBP','SGD'].map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">Frequency *</label>
            <select name="payFrequency" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm">
              {['WEEKLY','BI_WEEKLY','SEMI_MONTHLY','MONTHLY'].map(f => <option key={f} value={f}>{f.replace('_','-')}</option>)}
            </select>
          </div>
        </div>
        <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">Add Record</button>
      </form>

      {/* History table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Effective Date</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Base Salary</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Currency</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Frequency</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {employee.compensationHistory.map((comp, i) => (
              <tr key={comp.id} className={i === 0 ? 'bg-blue-50' : ''}>
                <td className="px-6 py-4 text-sm text-gray-900">
                  {new Date(comp.effectiveDate).toLocaleDateString()}
                  {i === 0 && <span className="ml-2 text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">Current</span>}
                </td>
                <td className="px-6 py-4 text-sm text-gray-900">{Number(comp.baseSalary).toLocaleString()}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{comp.currency}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{comp.payFrequency?.replace('_', '-')}</td>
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

### Task 6: Bank Accounts + Government IDs Pages

**Files:**
- Create: `apps/web/app/(dashboard)/employees/[id]/bank-accounts/page.tsx`
- Create: `apps/web/app/(dashboard)/employees/[id]/government-ids/page.tsx`
- Create: `apps/web/lib/actions/bank-accounts.ts`
- Create: `apps/web/lib/actions/government-ids.ts`

- [ ] **Step 1: Bank accounts server action**

```ts
// apps/web/lib/actions/bank-accounts.ts
'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const addBankAccountSchema = z.object({
  employeeId: z.string().uuid(),
  bankName: z.string().min(1),
  accountNumber: z.string().min(1),
  accountName: z.string().min(1),
  isPrimary: z.string().optional(),
})

export async function addBankAccount(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const data = addBankAccountSchema.parse(Object.fromEntries(formData))

  const employee = await prisma.employee.findFirst({
    where: { id: data.employeeId, companyId: session.user.companyId },
  })
  if (!employee) throw new Error('Employee not found')

  const isPrimary = data.isPrimary === 'true'

  if (isPrimary) {
    // Unset other primary accounts
    await prisma.bankAccount.updateMany({
      where: { employeeId: data.employeeId },
      data: { isPrimary: false },
    })
  }

  await prisma.bankAccount.create({
    data: {
      employeeId: data.employeeId,
      bankName: data.bankName,
      accountNumber: data.accountNumber,
      accountName: data.accountName,
      isPrimary,
    },
  })

  revalidatePath(`/employees/${data.employeeId}/bank-accounts`)
}
```

- [ ] **Step 2: Bank accounts page**

```tsx
// apps/web/app/(dashboard)/employees/[id]/bank-accounts/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect, notFound } from 'next/navigation'
import { addBankAccount } from '@/lib/actions/bank-accounts'

export default async function BankAccountsPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const employee = await prisma.employee.findFirst({
    where: { id: params.id, companyId: session.user.companyId, deletedAt: null },
    include: { bankAccounts: true },
  })

  if (!employee) notFound()

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-medium text-gray-900">Bank Accounts</h2>

      <form action={addBankAccount} className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <h3 className="text-sm font-medium text-gray-700">Add Bank Account</h3>
        <input type="hidden" name="employeeId" value={params.id} />
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600">Bank Name *</label>
            <input name="bankName" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">Account Number *</label>
            <input name="accountNumber" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">Account Name *</label>
            <input name="accountName" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm text-gray-600">
              <input type="checkbox" name="isPrimary" value="true" />
              Set as primary
            </label>
          </div>
        </div>
        <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">Add Account</button>
      </form>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Bank</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Account Number</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Account Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Primary</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {employee.bankAccounts.map(acc => (
              <tr key={acc.id}>
                <td className="px-6 py-4 text-sm text-gray-900">{acc.bankName}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{acc.accountNumber}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{acc.accountName}</td>
                <td className="px-6 py-4">
                  {acc.isPrimary && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">Primary</span>}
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

- [ ] **Step 3: Government IDs server action**

```ts
// apps/web/lib/actions/government-ids.ts
'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const addGovernmentIdSchema = z.object({
  employeeId: z.string().uuid(),
  idType: z.string().min(1),
  idNumber: z.string().min(1),
  countryCode: z.string().min(2).max(2),
})

export async function addGovernmentId(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const data = addGovernmentIdSchema.parse(Object.fromEntries(formData))

  const employee = await prisma.employee.findFirst({
    where: { id: data.employeeId, companyId: session.user.companyId },
  })
  if (!employee) throw new Error('Employee not found')

  await prisma.governmentId.create({
    data: {
      employeeId: data.employeeId,
      idType: data.idType,
      idNumber: data.idNumber,
      countryCode: data.countryCode,
    },
  })

  revalidatePath(`/employees/${data.employeeId}/government-ids`)
}
```

- [ ] **Step 4: Government IDs page**

```tsx
// apps/web/app/(dashboard)/employees/[id]/government-ids/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect, notFound } from 'next/navigation'
import { addGovernmentId } from '@/lib/actions/government-ids'

const ID_TYPES_BY_COUNTRY: Record<string, string[]> = {
  PH: ['SSS', 'PhilHealth', 'Pag-IBIG (HDMF)', 'TIN', 'UMID', 'Passport', 'Driver\'s License'],
  US: ['SSN', 'EIN', 'Passport', 'Driver\'s License', 'State ID'],
  AU: ['TFN', 'ABN', 'Medicare', 'Passport'],
  CA: ['SIN', 'Passport', 'Driver\'s License'],
  GB: ['NI Number', 'Passport', 'Driver\'s License'],
  SG: ['NRIC', 'FIN', 'Passport', 'CPF Account'],
}

export default async function GovernmentIdsPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const employee = await prisma.employee.findFirst({
    where: { id: params.id, companyId: session.user.companyId, deletedAt: null },
    include: {
      governmentIds: true,
      company: { select: { countryCode: true } },
    },
  })

  if (!employee) notFound()

  const idTypes = ID_TYPES_BY_COUNTRY[employee.company.countryCode] ?? ['National ID', 'Passport', 'Tax ID']

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-medium text-gray-900">Government IDs</h2>

      <form action={addGovernmentId} className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <h3 className="text-sm font-medium text-gray-700">Add Government ID</h3>
        <input type="hidden" name="employeeId" value={params.id} />
        <input type="hidden" name="countryCode" value={employee.company.countryCode} />
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600">ID Type *</label>
            <select name="idType" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm">
              {idTypes.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">ID Number *</label>
            <input name="idNumber" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
        </div>
        <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">Add ID</button>
      </form>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Number</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Country</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {employee.governmentIds.map(id => (
              <tr key={id.id}>
                <td className="px-6 py-4 text-sm font-medium text-gray-900">{id.idType}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{id.idNumber}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{id.countryCode}</td>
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

### Task 7: Commit

- [ ] **Step 1: Install any missing deps**

```bash
cd apps/web && pnpm add zod
```

- [ ] **Step 2: Commit all employee module files**

```bash
git add apps/web/app/\(dashboard\)/employees apps/web/components/employees apps/web/lib/actions/employees.ts apps/web/lib/actions/compensation.ts apps/web/lib/actions/bank-accounts.ts apps/web/lib/actions/government-ids.ts apps/web/lib/validations/
git commit -m "feat: add employee management module with CRUD, compensation history, bank accounts, and government IDs"
```
