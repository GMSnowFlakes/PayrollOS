# Leave Management Module Implementation Plan

> **For agentic workers:** Execute task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the leave management module — leave types, leave balances, leave requests (employee self-service), and manager approval workflow.

**Architecture:** Next.js App Router under `(dashboard)/leave/`, server actions, Prisma. Leave requests use the existing approval_requests table for approval tracking.

**Tech Stack:** Next.js 14 App Router, TypeScript strict, Prisma ORM, Tailwind CSS

---

## File Structure

```
apps/web/app/(dashboard)/leave/
├── page.tsx                          # Leave requests list (manager view)
├── types/page.tsx                    # Leave type configuration (admin)
├── balances/page.tsx                 # Team leave balances overview
├── request/page.tsx                  # Submit leave request (employee)
└── [requestId]/page.tsx              # Leave request detail + approve/reject

apps/web/components/leave/
├── leave-request-card.tsx            # Request card with status
├── leave-status-badge.tsx            # PENDING/APPROVED/REJECTED badge
├── leave-request-form.tsx            # Submit leave request form
└── leave-balance-table.tsx           # Employee balances table

apps/web/lib/actions/leave.ts         # Server actions for leave
```

---

### Task 1: Leave Status Badge + Request Card

- [ ] **Step 1: Create leave status badge**

```tsx
// apps/web/components/leave/leave-status-badge.tsx
type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED'

const STATUS_CONFIG: Record<LeaveStatus, string> = {
  PENDING:   'bg-yellow-100 text-yellow-700',
  APPROVED:  'bg-green-100 text-green-700',
  REJECTED:  'bg-red-100 text-red-700',
  CANCELLED: 'bg-gray-100 text-gray-500',
}

export function LeaveStatusBadge({ status }: { status: LeaveStatus }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_CONFIG[status] ?? STATUS_CONFIG.PENDING}`}>
      {status}
    </span>
  )
}
```

- [ ] **Step 2: Create leave request card**

```tsx
// apps/web/components/leave/leave-request-card.tsx
import Link from 'next/link'
import { LeaveStatusBadge } from './leave-status-badge'

type LeaveRequest = {
  id: string
  startDate: Date
  endDate: Date
  status: string
  reason: string | null
  leaveType: { name: string; paid: boolean }
  employee: { profile: { firstName: string; lastName: string } | null }
}

export function LeaveRequestCard({ request }: { request: LeaveRequest }) {
  const days = Math.ceil((new Date(request.endDate).getTime() - new Date(request.startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1
  const name = request.employee.profile
    ? `${request.employee.profile.firstName} ${request.employee.profile.lastName}`
    : 'Unknown Employee'

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-900">{name}</p>
          <p className="text-xs text-gray-500 mt-0.5">
            {request.leaveType.name} • {days} day{days !== 1 ? 's' : ''} • {request.leaveType.paid ? 'Paid' : 'Unpaid'}
          </p>
          <p className="text-xs text-gray-400 mt-0.5">
            {new Date(request.startDate).toLocaleDateString()} – {new Date(request.endDate).toLocaleDateString()}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <LeaveStatusBadge status={request.status as any} />
          <Link href={`/leave/${request.id}`} className="text-sm text-blue-600 hover:text-blue-800">View →</Link>
        </div>
      </div>
      {request.reason && (
        <p className="mt-3 text-xs text-gray-500 italic">"{request.reason}"</p>
      )}
    </div>
  )
}
```

---

### Task 2: Leave Server Actions

- [ ] **Step 1: Create leave server actions**

```ts
// apps/web/lib/actions/leave.ts
'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const requestLeaveSchema = z.object({
  leaveTypeId: z.string().uuid(),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  reason: z.string().optional(),
})

export async function requestLeave(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const data = requestLeaveSchema.parse(Object.fromEntries(formData))

  // Get employee for this user
  const employee = await prisma.employee.findFirst({
    where: { userId: session.user.id, companyId: session.user.companyId },
  })
  if (!employee) throw new Error('Employee record not found for your account')

  // Validate leave type belongs to company
  const leaveType = await prisma.leaveType.findFirst({
    where: { id: data.leaveTypeId, companyId: session.user.companyId },
  })
  if (!leaveType) throw new Error('Invalid leave type')

  await prisma.leaveRequest.create({
    data: {
      employeeId: employee.id,
      leaveTypeId: data.leaveTypeId,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      reason: data.reason ?? null,
      status: 'PENDING',
    },
  })

  revalidatePath('/leave')
}

export async function approveLeaveRequest(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const requestId = formData.get('requestId') as string
  const action = formData.get('action') as 'approve' | 'reject'

  const request = await prisma.leaveRequest.findFirst({
    where: {
      id: requestId,
      employee: { companyId: session.user.companyId },
      status: 'PENDING',
    },
  })
  if (!request) throw new Error('Leave request not found or already actioned')

  await prisma.leaveRequest.update({
    where: { id: requestId },
    data: { status: action === 'approve' ? 'APPROVED' : 'REJECTED' },
  })

  revalidatePath(`/leave/${requestId}`)
  revalidatePath('/leave')
}

export async function createLeaveType(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error('Unauthorized')

  const roles = ['SUPER_ADMIN', 'COMPANY_ADMIN']
  if (!roles.includes(session.user.role)) throw new Error('Forbidden')

  const name = formData.get('name') as string
  const paid = formData.get('paid') === 'true'
  const daysPerYear = parseInt(formData.get('daysPerYear') as string)

  await prisma.leaveType.create({
    data: {
      companyId: session.user.companyId,
      name,
      paid,
      accrualRules: { daysPerYear },
    },
  })

  revalidatePath('/leave/types')
}
```

---

### Task 3: Leave List + Types Pages

- [ ] **Step 1: Leave list page (manager view)**

```tsx
// apps/web/app/(dashboard)/leave/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { LeaveRequestCard } from '@/components/leave/leave-request-card'

export default async function LeavePage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const requests = await prisma.leaveRequest.findMany({
    where: {
      employee: { companyId: session.user.companyId, deletedAt: null },
    },
    include: {
      leaveType: { select: { name: true, paid: true } },
      employee: { include: { profile: { select: { firstName: true, lastName: true } } } },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  })

  const pending = requests.filter(r => r.status === 'PENDING')
  const others = requests.filter(r => r.status !== 'PENDING')

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">Leave</h1>
        <div className="flex gap-3">
          <Link href="/leave/types" className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
            Leave Types
          </Link>
          <Link href="/leave/request" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">
            + Request Leave
          </Link>
        </div>
      </div>

      {pending.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-gray-700">Pending Approval ({pending.length})</h2>
          {pending.map(r => <LeaveRequestCard key={r.id} request={r as any} />)}
        </div>
      )}

      {others.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-gray-700">Past Requests</h2>
          {others.map(r => <LeaveRequestCard key={r.id} request={r as any} />)}
        </div>
      )}

      {requests.length === 0 && (
        <div className="text-center py-12 bg-white rounded-lg border border-dashed border-gray-300">
          <p className="text-gray-500">No leave requests yet.</p>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Leave types admin page**

```tsx
// apps/web/app/(dashboard)/leave/types/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import { createLeaveType } from '@/lib/actions/leave'

export default async function LeaveTypesPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const leaveTypes = await prisma.leaveType.findMany({
    where: { companyId: session.user.companyId },
    orderBy: { name: 'asc' },
  })

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-900">Leave Types</h1>

      <form action={createLeaveType} className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <h2 className="text-sm font-medium text-gray-700">Add Leave Type</h2>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600">Name *</label>
            <input name="name" required placeholder="Annual Leave" className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">Days Per Year *</label>
            <input name="daysPerYear" type="number" required placeholder="15" className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm text-gray-600">
              <input type="checkbox" name="paid" value="true" defaultChecked />
              Paid leave
            </label>
          </div>
        </div>
        <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">Add Type</button>
      </form>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Paid</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Days/Year</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {leaveTypes.map(lt => (
              <tr key={lt.id}>
                <td className="px-6 py-4 text-sm font-medium text-gray-900">{lt.name}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{lt.paid ? 'Yes' : 'No'}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{(lt.accrualRules as any)?.daysPerYear ?? '—'}</td>
              </tr>
            ))}
            {leaveTypes.length === 0 && (
              <tr><td colSpan={3} className="px-6 py-8 text-center text-sm text-gray-500">No leave types configured.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
```

---

### Task 4: Leave Request Form + Detail Page

- [ ] **Step 1: Leave request form page**

```tsx
// apps/web/app/(dashboard)/leave/request/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import { requestLeave } from '@/lib/actions/leave'

export default async function RequestLeavePage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const leaveTypes = await prisma.leaveType.findMany({
    where: { companyId: session.user.companyId },
    orderBy: { name: 'asc' },
  })

  return (
    <div className="max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Request Leave</h1>
        <p className="mt-1 text-sm text-gray-500">Submit a leave request for approval</p>
      </div>

      <form action={requestLeave} className="bg-white rounded-lg border border-gray-200 p-6 space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700">Leave Type *</label>
          <select name="leaveTypeId" required className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">Select leave type...</option>
            {leaveTypes.map(lt => <option key={lt.id} value={lt.id}>{lt.name} ({lt.paid ? 'Paid' : 'Unpaid'})</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Start Date *</label>
            <input name="startDate" type="date" required className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">End Date *</label>
            <input name="endDate" type="date" required className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Reason (optional)</label>
          <textarea name="reason" rows={3} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div className="flex gap-3">
          <a href="/leave" className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</a>
          <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">Submit Request</button>
        </div>
      </form>
    </div>
  )
}
```

- [ ] **Step 2: Leave request detail + approve/reject page**

```tsx
// apps/web/app/(dashboard)/leave/[requestId]/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect, notFound } from 'next/navigation'
import { LeaveStatusBadge } from '@/components/leave/leave-status-badge'
import { approveLeaveRequest } from '@/lib/actions/leave'

export default async function LeaveRequestDetailPage({ params }: { params: { requestId: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const request = await prisma.leaveRequest.findFirst({
    where: {
      id: params.requestId,
      employee: { companyId: session.user.companyId },
    },
    include: {
      leaveType: true,
      employee: { include: { profile: { select: { firstName: true, lastName: true } } } },
    },
  })

  if (!request) notFound()

  const days = Math.ceil((new Date(request.endDate).getTime() - new Date(request.startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1
  const name = request.employee.profile
    ? `${request.employee.profile.firstName} ${request.employee.profile.lastName}`
    : 'Unknown'

  const canAction = request.status === 'PENDING' &&
    ['SUPER_ADMIN', 'COMPANY_ADMIN', 'HR_MANAGER', 'MANAGER'].includes(session.user.role)

  return (
    <div className="max-w-lg space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold text-gray-900">Leave Request</h1>
        <LeaveStatusBadge status={request.status as any} />
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <dl className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-gray-500">Employee</dt>
            <dd className="font-medium text-gray-900 mt-0.5">{name}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Leave Type</dt>
            <dd className="font-medium text-gray-900 mt-0.5">{request.leaveType.name}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Period</dt>
            <dd className="font-medium text-gray-900 mt-0.5">
              {new Date(request.startDate).toLocaleDateString()} – {new Date(request.endDate).toLocaleDateString()}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Duration</dt>
            <dd className="font-medium text-gray-900 mt-0.5">{days} day{days !== 1 ? 's' : ''}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Paid</dt>
            <dd className="font-medium text-gray-900 mt-0.5">{request.leaveType.paid ? 'Yes' : 'No'}</dd>
          </div>
        </dl>
        {request.reason && (
          <div>
            <p className="text-sm text-gray-500">Reason</p>
            <p className="mt-0.5 text-sm text-gray-900 italic">"{request.reason}"</p>
          </div>
        )}
      </div>

      {canAction && (
        <div className="flex gap-3">
          <form action={approveLeaveRequest} className="flex-1">
            <input type="hidden" name="requestId" value={request.id} />
            <input type="hidden" name="action" value="approve" />
            <button type="submit" className="w-full py-2.5 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700">
              ✓ Approve
            </button>
          </form>
          <form action={approveLeaveRequest} className="flex-1">
            <input type="hidden" name="requestId" value={request.id} />
            <input type="hidden" name="action" value="reject" />
            <button type="submit" className="w-full py-2.5 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700">
              ✗ Reject
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
```

---

### Task 5: Commit

- [ ] **Step 1: Commit all leave module files**

```bash
git add apps/web/app/\(dashboard\)/leave apps/web/components/leave apps/web/lib/actions/leave.ts
git commit -m "feat: add leave management module with request submission, approval workflow, and leave type config"
```
