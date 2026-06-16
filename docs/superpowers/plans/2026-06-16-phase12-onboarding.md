# Phase 12: Onboarding & Offboarding Workflows

> **For agentic workers:** Execute task-by-task.

**Goal:** Build employee onboarding checklists and offboarding workflows with task assignment, document collection tracking, and clearance flow.

**Architecture:** Next.js App Router pages under `(dashboard)/onboarding/` and `(dashboard)/offboarding/`, server actions, Prisma queries.

**Tech Stack:** Next.js 14, TypeScript strict, Prisma, Tailwind CSS

---

## File Structure

```
apps/web/app/(dashboard)/onboarding/
├── page.tsx                  # Onboarding list (pending new hires)
└── [employeeId]/page.tsx     # Onboarding checklist for specific employee

apps/web/app/(dashboard)/offboarding/
├── page.tsx                  # Offboarding list
└── [employeeId]/page.tsx     # Offboarding clearance checklist

apps/web/lib/actions/onboarding.ts    # Server actions
apps/web/components/onboarding/
├── checklist-item.tsx        # Single checklist step with complete toggle
└── onboarding-status-badge.tsx
```

---

### Task 1: Onboarding List Page

```tsx
// apps/web/app/(dashboard)/onboarding/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function OnboardingPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  // Get employees hired in last 90 days or with PENDING status
  const newHires = await prisma.employee.findMany({
    where: {
      companyId: session.user.companyId,
      status: 'ACTIVE',
      hireDate: { gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) },
    },
    include: { profile: true, onboardingTasks: true },
    orderBy: { hireDate: 'desc' },
    take: 20,
  })

  const getCompletion = (tasks: any[]) => {
    if (!tasks || tasks.length === 0) return 0
    return Math.round((tasks.filter((t: any) => t.completedAt).length / tasks.length) * 100)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Onboarding</h1>
          <p className="text-sm text-gray-500 mt-0.5">New hires in the last 90 days</p>
        </div>
      </div>

      {newHires.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <p className="text-sm text-gray-400">No active onboarding employees.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {newHires.map(emp => {
            const completion = getCompletion(emp.onboardingTasks)
            const name = emp.profile ? `${emp.profile.firstName} ${emp.profile.lastName}` : emp.employeeCode
            return (
              <Link key={emp.id} href={`/onboarding/${emp.id}`}
                className="bg-white rounded-lg border border-gray-200 p-5 hover:shadow-md transition-shadow">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-sm font-semibold">
                    {name[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{name}</p>
                    <p className="text-xs text-gray-400">
                      Hired {emp.hireDate ? new Date(emp.hireDate).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                </div>
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                    <span>Progress</span>
                    <span>{completion}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5">
                    <div className="bg-blue-600 h-1.5 rounded-full transition-all" style={{ width: `${completion}%` }} />
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
```

### Task 2: Onboarding Checklist for Employee

```tsx
// apps/web/app/(dashboard)/onboarding/[employeeId]/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect, notFound } from 'next/navigation'
import { completeOnboardingTask, createOnboardingTasks } from '@/lib/actions/onboarding'

const DEFAULT_TASKS = [
  'Complete personal information form',
  'Submit government-issued IDs',
  'Provide bank account details',
  'Sign employment contract',
  'Complete tax forms',
  'IT equipment setup',
  'Security access provisioned',
  'Benefits enrollment',
  'Meet with manager',
  'Complete company policy acknowledgement',
]

export default async function OnboardingDetailPage({ params }: { params: { employeeId: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const employee = await prisma.employee.findFirst({
    where: { id: params.employeeId, companyId: session.user.companyId },
    include: { profile: true, onboardingTasks: { orderBy: { createdAt: 'asc' } } },
  })

  if (!employee) notFound()

  const name = employee.profile
    ? `${employee.profile.firstName} ${employee.profile.lastName}`
    : employee.employeeCode

  const completed = employee.onboardingTasks.filter(t => t.completedAt).length
  const total = employee.onboardingTasks.length

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Onboarding: {name}</h1>
        <p className="text-sm text-gray-500 mt-0.5">{completed}/{total} tasks completed</p>
      </div>

      {/* Initialize tasks if none */}
      {total === 0 && (
        <form action={createOnboardingTasks}>
          <input type="hidden" name="employeeId" value={params.employeeId} />
          <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">
            Initialize Default Checklist
          </button>
        </form>
      )}

      {total > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100">
          {employee.onboardingTasks.map(task => (
            <div key={task.id} className="flex items-center gap-4 px-6 py-4">
              <form action={completeOnboardingTask}>
                <input type="hidden" name="taskId" value={task.id} />
                <input type="hidden" name="employeeId" value={params.employeeId} />
                <button type="submit"
                  disabled={!!task.completedAt}
                  className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                    task.completedAt
                      ? 'bg-green-500 border-green-500 text-white cursor-default'
                      : 'border-gray-300 hover:border-blue-500 cursor-pointer'
                  }`}>
                  {task.completedAt && <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                </button>
              </form>
              <div className="flex-1">
                <p className={`text-sm ${task.completedAt ? 'line-through text-gray-400' : 'text-gray-700'}`}>
                  {task.title}
                </p>
                {task.completedAt && (
                  <p className="text-xs text-gray-400 mt-0.5">
                    Completed {new Date(task.completedAt).toLocaleDateString()}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
```

### Task 3: Server Actions

```ts
// apps/web/lib/actions/onboarding.ts
'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { revalidatePath } from 'next/cache'

const DEFAULT_ONBOARDING_TASKS = [
  'Complete personal information form',
  'Submit government-issued IDs',
  'Provide bank account details',
  'Sign employment contract',
  'Complete tax forms',
  'IT equipment setup',
  'Security access provisioned',
  'Benefits enrollment',
  'Meet with manager',
  'Complete company policy acknowledgement',
]

export async function createOnboardingTasks(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const employeeId = formData.get('employeeId') as string

  // Verify employee belongs to this company
  const employee = await prisma.employee.findFirst({
    where: { id: employeeId, companyId: session.user.companyId },
  })
  if (!employee) throw new Error('Employee not found')

  await prisma.onboardingTask.createMany({
    data: DEFAULT_ONBOARDING_TASKS.map(title => ({
      employeeId,
      title,
    })),
  })

  revalidatePath(`/onboarding/${employeeId}`)
}

export async function completeOnboardingTask(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const taskId = formData.get('taskId') as string
  const employeeId = formData.get('employeeId') as string

  // Verify employee belongs to company
  const employee = await prisma.employee.findFirst({
    where: { id: employeeId, companyId: session.user.companyId },
  })
  if (!employee) throw new Error('Unauthorized')

  await prisma.onboardingTask.update({
    where: { id: taskId },
    data: { completedAt: new Date(), completedBy: session.user.id },
  })

  revalidatePath(`/onboarding/${employeeId}`)
}
```

### Task 4: Offboarding Pages

```tsx
// apps/web/app/(dashboard)/offboarding/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function OffboardingPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const terminating = await prisma.employee.findMany({
    where: {
      companyId: session.user.companyId,
      OR: [
        { status: 'TERMINATED' },
        { status: 'INACTIVE' },
      ],
      updatedAt: { gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) },
    },
    include: { profile: true },
    orderBy: { updatedAt: 'desc' },
    take: 20,
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Offboarding</h1>
        <p className="text-sm text-gray-500 mt-0.5">Departing employees in the last 90 days</p>
      </div>

      {terminating.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <p className="text-sm text-gray-400">No offboarding employees.</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Employee</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Last Updated</th>
                <th className="relative px-6 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {terminating.map(emp => {
                const name = emp.profile
                  ? `${emp.profile.firstName} ${emp.profile.lastName}`
                  : emp.employeeCode
                return (
                  <tr key={emp.id}>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 text-xs font-semibold">
                          {name[0]?.toUpperCase()}
                        </div>
                        <span className="text-sm font-medium text-gray-900">{name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        emp.status === 'TERMINATED' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                      }`}>{emp.status}</span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-400">
                      {new Date(emp.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link href={`/offboarding/${emp.id}`} className="text-xs text-blue-600 hover:text-blue-800">
                        Clearance →
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
```

```tsx
// apps/web/app/(dashboard)/offboarding/[employeeId]/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect, notFound } from 'next/navigation'

const CLEARANCE_STEPS = [
  { id: 'final_payroll', label: 'Final payroll processed' },
  { id: 'equipment_returned', label: 'Equipment returned' },
  { id: 'access_revoked', label: 'System access revoked' },
  { id: 'documents_collected', label: 'Exit documents collected' },
  { id: 'clearance_signed', label: 'Clearance form signed' },
  { id: 'reference_letter', label: 'Reference letter issued' },
]

export default async function OffboardingDetailPage({ params }: { params: { employeeId: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const employee = await prisma.employee.findFirst({
    where: { id: params.employeeId, companyId: session.user.companyId },
    include: { profile: true },
  })

  if (!employee) notFound()

  const name = employee.profile
    ? `${employee.profile.firstName} ${employee.profile.lastName}`
    : employee.employeeCode

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Offboarding: {name}</h1>
        <p className="text-sm text-gray-500 mt-0.5">Status: <span className="font-medium">{employee.status}</span></p>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100">
        {CLEARANCE_STEPS.map((step, idx) => (
          <div key={step.id} className="flex items-center gap-4 px-6 py-4">
            <div className="w-6 h-6 rounded-full border-2 border-gray-300 flex items-center justify-center text-xs text-gray-500">
              {idx + 1}
            </div>
            <p className="text-sm text-gray-700">{step.label}</p>
            <div className="ml-auto">
              <button className="text-xs text-blue-600 hover:text-blue-800 border border-blue-200 px-2 py-0.5 rounded">
                Mark done
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
        <p className="text-sm text-amber-800">
          Ensure all clearance steps are complete before archiving this employee record.
        </p>
      </div>
    </div>
  )
}
```

### Task 5: Commit

```bash
git add apps/web/app/(dashboard)/onboarding apps/web/app/(dashboard)/offboarding apps/web/lib/actions/onboarding.ts
git commit -m "feat: add onboarding and offboarding workflow modules with task checklists"
```
