# Payroll Module UI Implementation Plan

> **For agentic workers:** Execute task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete payroll module UI — run payroll, preview entries, approval workflow, and finalize/distribute payslips.

**Architecture:** Next.js App Router pages under `(dashboard)/payroll/`, server actions trigger BullMQ jobs via API, approval state machine in database.

**Tech Stack:** Next.js 14 App Router, TypeScript strict, Prisma ORM, BullMQ (via API), shadcn/ui, Tailwind CSS

---

## File Structure

```
apps/web/app/(dashboard)/payroll/
├── page.tsx                          # Payroll runs list
├── run/page.tsx                      # Initiate new payroll run
├── [runId]/
│   ├── page.tsx                      # Run overview (status, progress)
│   ├── preview/page.tsx              # Preview all entries before approval
│   └── approve/page.tsx              # Approval action page

apps/web/components/payroll/
├── payroll-run-card.tsx              # Run card with status badge
├── payroll-status-badge.tsx          # PENDING/PROCESSING/PREVIEW/etc badge
├── payroll-entry-table.tsx           # Employee payroll entries table
├── approve-button.tsx                # Approval confirmation button
└── run-payroll-form.tsx              # Initiate payroll run form

apps/web/lib/actions/payroll.ts       # Server actions: initiateRun, approveRun, finalizeRun
apps/web/app/api/payroll/run/route.ts # API route that enqueues BullMQ job
```

---

### Task 1: Payroll Status Badge + Run Card

**Files:**
- Create: `apps/web/components/payroll/payroll-status-badge.tsx`
- Create: `apps/web/components/payroll/payroll-run-card.tsx`

- [ ] **Step 1: Create payroll status badge**

```tsx
// apps/web/components/payroll/payroll-status-badge.tsx
type PayrollStatus = 'PENDING' | 'PROCESSING' | 'PREVIEW' | 'AWAITING_APPROVAL' | 'APPROVED' | 'FINALIZED' | 'FAILED' | 'CANCELLED'

const STATUS_CONFIG: Record<PayrollStatus, { label: string; className: string }> = {
  PENDING:           { label: 'Pending',           className: 'bg-gray-100 text-gray-600' },
  PROCESSING:        { label: 'Processing',        className: 'bg-blue-100 text-blue-700 animate-pulse' },
  PREVIEW:           { label: 'Preview Ready',     className: 'bg-yellow-100 text-yellow-700' },
  AWAITING_APPROVAL: { label: 'Awaiting Approval', className: 'bg-orange-100 text-orange-700' },
  APPROVED:          { label: 'Approved',          className: 'bg-green-100 text-green-700' },
  FINALIZED:         { label: 'Finalized',         className: 'bg-emerald-100 text-emerald-800' },
  FAILED:            { label: 'Failed',            className: 'bg-red-100 text-red-700' },
  CANCELLED:         { label: 'Cancelled',         className: 'bg-gray-100 text-gray-400 line-through' },
}

export function PayrollStatusBadge({ status }: { status: PayrollStatus }) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.PENDING
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.className}`}>
      {config.label}
    </span>
  )
}
```

- [ ] **Step 2: Create payroll run card**

```tsx
// apps/web/components/payroll/payroll-run-card.tsx
import Link from 'next/link'
import { PayrollStatusBadge } from './payroll-status-badge'

type PayrollRun = {
  id: string
  status: string
  createdAt: Date
  finalizedAt: Date | null
  payrollPeriod: {
    startDate: Date
    endDate: Date
    frequency: string
  }
  _count: { payrollEntries: number }
}

export function PayrollRunCard({ run }: { run: PayrollRun }) {
  const period = run.payrollPeriod
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-5 hover:shadow-sm transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-900">
            {new Date(period.startDate).toLocaleDateString()} – {new Date(period.endDate).toLocaleDateString()}
          </p>
          <p className="text-xs text-gray-500 mt-0.5">{period.frequency} • {run._count.payrollEntries} employees</p>
        </div>
        <div className="flex items-center gap-3">
          <PayrollStatusBadge status={run.status as any} />
          <Link href={`/payroll/${run.id}`} className="text-sm text-blue-600 hover:text-blue-800 font-medium">
            View →
          </Link>
        </div>
      </div>
      <p className="text-xs text-gray-400 mt-3">Created {new Date(run.createdAt).toLocaleString()}</p>
    </div>
  )
}
```

---

### Task 2: Payroll Runs List Page

**Files:**
- Create: `apps/web/app/(dashboard)/payroll/page.tsx`

- [ ] **Step 1: Create payroll list page**

```tsx
// apps/web/app/(dashboard)/payroll/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { PayrollRunCard } from '@/components/payroll/payroll-run-card'

export default async function PayrollPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const runs = await prisma.payrollRun.findMany({
    where: {
      payrollPeriod: { companyId: session.user.companyId },
    },
    include: {
      payrollPeriod: {
        select: { startDate: true, endDate: true, frequency: true },
      },
      _count: { select: { payrollEntries: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 20,
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Payroll</h1>
          <p className="mt-1 text-sm text-gray-500">Manage payroll runs for your company</p>
        </div>
        <Link
          href="/payroll/run"
          className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
        >
          + Run Payroll
        </Link>
      </div>

      {runs.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-lg border border-dashed border-gray-300">
          <p className="text-gray-500">No payroll runs yet.</p>
          <Link href="/payroll/run" className="mt-2 text-blue-600 text-sm">Start your first run →</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {runs.map(run => <PayrollRunCard key={run.id} run={run} />)}
        </div>
      )}
    </div>
  )
}
```

---

### Task 3: Initiate Payroll Run

**Files:**
- Create: `apps/web/app/(dashboard)/payroll/run/page.tsx`
- Create: `apps/web/components/payroll/run-payroll-form.tsx`
- Create: `apps/web/lib/actions/payroll.ts`
- Create: `apps/web/app/api/payroll/run/route.ts`

- [ ] **Step 1: Create payroll server actions**

```ts
// apps/web/lib/actions/payroll.ts
'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'

const initiateRunSchema = z.object({
  startDate: z.string().min(1, 'Start date required'),
  endDate: z.string().min(1, 'End date required'),
  frequency: z.enum(['WEEKLY', 'BI_WEEKLY', 'SEMI_MONTHLY', 'MONTHLY']),
})

export async function initiatePayrollRun(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const roles = ['SUPER_ADMIN', 'COMPANY_ADMIN', 'PAYROLL_MANAGER']
  if (!roles.includes(session.user.role)) throw new Error('Forbidden')

  const data = initiateRunSchema.parse(Object.fromEntries(formData))

  const run = await prisma.$transaction(async (tx) => {
    // Create or find payroll period
    const period = await tx.payrollPeriod.create({
      data: {
        companyId: session.user.companyId,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        frequency: data.frequency,
        status: 'LOCKED',
      },
    })

    // Create payroll run
    const payrollRun = await tx.payrollRun.create({
      data: {
        payrollPeriodId: period.id,
        status: 'PENDING',
        initiatedById: session.user.id,
      },
    })

    return payrollRun
  })

  // Enqueue BullMQ job via API route
  await fetch(`${process.env.NEXTAUTH_URL}/api/payroll/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ runId: run.id }),
  })

  revalidatePath('/payroll')
  redirect(`/payroll/${run.id}`)
}

export async function approvePayrollRun(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const runId = formData.get('runId') as string
  if (!runId) throw new Error('Run ID required')

  const run = await prisma.payrollRun.findFirst({
    where: {
      id: runId,
      payrollPeriod: { companyId: session.user.companyId },
      status: { in: ['PREVIEW', 'AWAITING_APPROVAL'] },
    },
  })
  if (!run) throw new Error('Run not found or not in approvable state')

  await prisma.payrollRun.update({
    where: { id: runId },
    data: {
      status: 'APPROVED',
      approvedById: session.user.id,
    },
  })

  // Trigger finalization via API
  await fetch(`${process.env.NEXTAUTH_URL}/api/payroll/finalize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ runId }),
  })

  revalidatePath(`/payroll/${runId}`)
  redirect(`/payroll/${runId}`)
}
```

- [ ] **Step 2: Create API route for BullMQ enqueue**

```ts
// apps/web/app/api/payroll/run/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { payrollQueue } from '@payrollos/worker'

export async function POST(req: NextRequest) {
  try {
    const { runId } = await req.json()
    if (!runId) return NextResponse.json({ error: 'runId required' }, { status: 400 })

    await payrollQueue.add('process-payroll', { runId }, {
      jobId: `payroll-run-${runId}`,
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
    })

    return NextResponse.json({ queued: true })
  } catch (error) {
    console.error('Failed to enqueue payroll job:', error)
    return NextResponse.json({ error: 'Failed to enqueue' }, { status: 500 })
  }
}
```

- [ ] **Step 3: Create run payroll form**

```tsx
// apps/web/components/payroll/run-payroll-form.tsx
'use client'

import { useActionState } from 'react'
import { initiatePayrollRun } from '@/lib/actions/payroll'

export function RunPayrollForm() {
  const [error, formAction, isPending] = useActionState(
    async (_: unknown, formData: FormData) => {
      try {
        await initiatePayrollRun(formData)
        return null
      } catch (e) {
        return e instanceof Error ? e.message : 'Failed to start payroll run'
      }
    },
    null
  )

  // Default date range: current month
  const now = new Date()
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0]

  return (
    <form action={formAction} className="bg-white rounded-lg border border-gray-200 p-6 space-y-6 max-w-lg">
      {error && (
        <div className="rounded-md bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700">Pay Period Start *</label>
        <input name="startDate" type="date" required defaultValue={firstDay}
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Pay Period End *</label>
        <input name="endDate" type="date" required defaultValue={lastDay}
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Pay Frequency *</label>
        <select name="frequency" required
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="MONTHLY">Monthly</option>
          <option value="SEMI_MONTHLY">Semi-Monthly</option>
          <option value="BI_WEEKLY">Bi-Weekly</option>
          <option value="WEEKLY">Weekly</option>
        </select>
      </div>

      <div className="bg-yellow-50 rounded-md p-4 text-sm text-yellow-700">
        ⚠️ Starting a payroll run will lock the pay period and begin calculations for all active employees.
      </div>

      <div className="flex gap-3">
        <a href="/payroll" className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
          Cancel
        </a>
        <button type="submit" disabled={isPending}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50">
          {isPending ? 'Starting...' : 'Start Payroll Run'}
        </button>
      </div>
    </form>
  )
}
```

- [ ] **Step 4: Create run payroll page**

```tsx
// apps/web/app/(dashboard)/payroll/run/page.tsx
import { RunPayrollForm } from '@/components/payroll/run-payroll-form'

export default function RunPayrollPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Run Payroll</h1>
        <p className="mt-1 text-sm text-gray-500">Select the pay period and start payroll calculations</p>
      </div>
      <RunPayrollForm />
    </div>
  )
}
```

---

### Task 4: Payroll Run Detail + Preview

**Files:**
- Create: `apps/web/app/(dashboard)/payroll/[runId]/page.tsx`
- Create: `apps/web/app/(dashboard)/payroll/[runId]/preview/page.tsx`
- Create: `apps/web/components/payroll/payroll-entry-table.tsx`

- [ ] **Step 1: Create payroll entry table**

```tsx
// apps/web/components/payroll/payroll-entry-table.tsx
type PayrollEntry = {
  id: string
  grossPay: string | number
  netPay: string | number
  currency: string
  employee: {
    employeeNumber: string
    profile: { firstName: string; lastName: string } | null
  }
}

export function PayrollEntryTable({ entries }: { entries: PayrollEntry[] }) {
  const total = entries.reduce((sum, e) => sum + Number(e.netPay), 0)
  const currency = entries[0]?.currency ?? 'USD'

  return (
    <div className="space-y-3">
      <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Employee</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Gross Pay</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Deductions</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Net Pay</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {entries.map(entry => {
              const gross = Number(entry.grossPay)
              const net = Number(entry.netPay)
              const deductions = gross - net
              const name = entry.employee.profile
                ? `${entry.employee.profile.firstName} ${entry.employee.profile.lastName}`
                : entry.employee.employeeNumber

              return (
                <tr key={entry.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <p className="text-sm font-medium text-gray-900">{name}</p>
                    <p className="text-xs text-gray-500">#{entry.employee.employeeNumber}</p>
                  </td>
                  <td className="px-6 py-4 text-right text-sm text-gray-900">{gross.toLocaleString()}</td>
                  <td className="px-6 py-4 text-right text-sm text-red-600">-{deductions.toLocaleString()}</td>
                  <td className="px-6 py-4 text-right text-sm font-semibold text-gray-900">{net.toLocaleString()}</td>
                </tr>
              )
            })}
          </tbody>
          <tfoot className="bg-gray-50">
            <tr>
              <td className="px-6 py-3 text-sm font-medium text-gray-900">Total ({entries.length} employees)</td>
              <td colSpan={2}></td>
              <td className="px-6 py-3 text-right text-sm font-bold text-gray-900">{currency} {total.toLocaleString()}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create run detail page**

```tsx
// apps/web/app/(dashboard)/payroll/[runId]/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { PayrollStatusBadge } from '@/components/payroll/payroll-status-badge'

export default async function PayrollRunPage({ params }: { params: { runId: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const run = await prisma.payrollRun.findFirst({
    where: {
      id: params.runId,
      payrollPeriod: { companyId: session.user.companyId },
    },
    include: {
      payrollPeriod: true,
      initiatedBy: { select: { email: true } },
      approvedBy: { select: { email: true } },
      _count: { select: { payrollEntries: true } },
    },
  })

  if (!run) notFound()

  const canPreview = ['PREVIEW', 'AWAITING_APPROVAL', 'APPROVED', 'FINALIZED'].includes(run.status)
  const canApprove = ['PREVIEW', 'AWAITING_APPROVAL'].includes(run.status)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold text-gray-900">Payroll Run</h1>
            <PayrollStatusBadge status={run.status as any} />
          </div>
          <p className="mt-1 text-sm text-gray-500">
            {new Date(run.payrollPeriod.startDate).toLocaleDateString()} – {new Date(run.payrollPeriod.endDate).toLocaleDateString()}
          </p>
        </div>
        <div className="flex gap-3">
          {canPreview && (
            <Link href={`/payroll/${params.runId}/preview`}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
              View Entries
            </Link>
          )}
          {canApprove && (
            <Link href={`/payroll/${params.runId}/approve`}
              className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700">
              Approve & Finalize
            </Link>
          )}
        </div>
      </div>

      {/* Status timeline */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-sm font-medium text-gray-700 mb-4">Run Details</h2>
        <dl className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-gray-500">Employees</dt>
            <dd className="font-medium text-gray-900 mt-0.5">{run._count.payrollEntries}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Initiated By</dt>
            <dd className="font-medium text-gray-900 mt-0.5">{run.initiatedBy?.email ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Approved By</dt>
            <dd className="font-medium text-gray-900 mt-0.5">{run.approvedBy?.email ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Finalized At</dt>
            <dd className="font-medium text-gray-900 mt-0.5">
              {run.finalizedAt ? new Date(run.finalizedAt).toLocaleString() : '—'}
            </dd>
          </div>
        </dl>
      </div>

      {run.status === 'PROCESSING' && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-700">
          ⏳ Payroll calculations are in progress. This page will update when complete.
        </div>
      )}

      {run.status === 'FAILED' && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
          ❌ Payroll run failed. Please check the system logs and try again.
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 3: Create preview page**

```tsx
// apps/web/app/(dashboard)/payroll/[runId]/preview/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { PayrollEntryTable } from '@/components/payroll/payroll-entry-table'
import { PayrollStatusBadge } from '@/components/payroll/payroll-status-badge'

export default async function PayrollPreviewPage({ params }: { params: { runId: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const run = await prisma.payrollRun.findFirst({
    where: {
      id: params.runId,
      payrollPeriod: { companyId: session.user.companyId },
    },
    include: {
      payrollPeriod: true,
      payrollEntries: {
        include: {
          employee: {
            include: { profile: { select: { firstName: true, lastName: true } } },
          },
        },
      },
    },
  })

  if (!run) notFound()

  const canApprove = ['PREVIEW', 'AWAITING_APPROVAL'].includes(run.status)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Payroll Preview</h1>
          <div className="flex items-center gap-3 mt-1">
            <p className="text-sm text-gray-500">
              {new Date(run.payrollPeriod.startDate).toLocaleDateString()} – {new Date(run.payrollPeriod.endDate).toLocaleDateString()}
            </p>
            <PayrollStatusBadge status={run.status as any} />
          </div>
        </div>
        <div className="flex gap-3">
          <Link href={`/payroll/${params.runId}`} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
            ← Back
          </Link>
          {canApprove && (
            <Link href={`/payroll/${params.runId}/approve`}
              className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700">
              Approve & Finalize
            </Link>
          )}
        </div>
      </div>

      {run.payrollEntries.length > 0 ? (
        <PayrollEntryTable entries={run.payrollEntries as any} />
      ) : (
        <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
          <p className="text-gray-500">No payroll entries yet. Processing may still be in progress.</p>
        </div>
      )}
    </div>
  )
}
```

---

### Task 5: Approval Page

**Files:**
- Create: `apps/web/app/(dashboard)/payroll/[runId]/approve/page.tsx`
- Create: `apps/web/components/payroll/approve-button.tsx`

- [ ] **Step 1: Create approve button**

```tsx
// apps/web/components/payroll/approve-button.tsx
'use client'

import { useActionState } from 'react'
import { approvePayrollRun } from '@/lib/actions/payroll'

export function ApproveButton({ runId }: { runId: string }) {
  const [error, formAction, isPending] = useActionState(
    async (_: unknown, formData: FormData) => {
      try {
        await approvePayrollRun(formData)
        return null
      } catch (e) {
        return e instanceof Error ? e.message : 'Approval failed'
      }
    },
    null
  )

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="runId" value={runId} />
      {error && (
        <div className="rounded-md bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}
      <button
        type="submit"
        disabled={isPending}
        className="w-full py-3 text-sm font-semibold text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
      >
        {isPending ? 'Approving...' : '✓ Approve & Release Payroll'}
      </button>
    </form>
  )
}
```

- [ ] **Step 2: Create approval page**

```tsx
// apps/web/app/(dashboard)/payroll/[runId]/approve/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { ApproveButton } from '@/components/payroll/approve-button'

export default async function ApprovePayrollPage({ params }: { params: { runId: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const run = await prisma.payrollRun.findFirst({
    where: {
      id: params.runId,
      payrollPeriod: { companyId: session.user.companyId },
      status: { in: ['PREVIEW', 'AWAITING_APPROVAL'] },
    },
    include: {
      payrollPeriod: true,
      _count: { select: { payrollEntries: true } },
      payrollEntries: {
        select: { netPay: true, currency: true },
      },
    },
  })

  if (!run) notFound()

  const totalNetPay = run.payrollEntries.reduce((sum, e) => sum + Number(e.netPay), 0)
  const currency = run.payrollEntries[0]?.currency ?? 'USD'

  return (
    <div className="max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Approve Payroll</h1>
        <p className="mt-1 text-sm text-gray-500">Review and confirm this payroll run</p>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <h2 className="text-sm font-medium text-gray-700">Summary</h2>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-gray-500">Pay Period</p>
            <p className="font-medium mt-0.5">
              {new Date(run.payrollPeriod.startDate).toLocaleDateString()} – {new Date(run.payrollPeriod.endDate).toLocaleDateString()}
            </p>
          </div>
          <div>
            <p className="text-gray-500">Employees</p>
            <p className="font-medium mt-0.5">{run._count.payrollEntries}</p>
          </div>
          <div className="col-span-2">
            <p className="text-gray-500">Total Net Pay</p>
            <p className="text-2xl font-bold text-gray-900 mt-0.5">{currency} {totalNetPay.toLocaleString()}</p>
          </div>
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-700">
        ⚠️ Approving will finalize this payroll run. Payslips will be generated and emailed to all employees. This action cannot be undone.
      </div>

      <ApproveButton runId={params.runId} />

      <Link href={`/payroll/${params.runId}/preview`}
        className="block text-center text-sm text-gray-500 hover:text-gray-700">
        ← Back to preview
      </Link>
    </div>
  )
}
```

---

### Task 6: Commit

- [ ] **Step 1: Commit all payroll module files**

```bash
git add apps/web/app/\(dashboard\)/payroll apps/web/components/payroll apps/web/lib/actions/payroll.ts apps/web/app/api/payroll/
git commit -m "feat: add payroll module UI with run initiation, preview, and approval workflow"
```
