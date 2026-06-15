# Reports Module Implementation Plan

> **For agentic workers:** Execute task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the reports module — payroll summary report, labor cost by department, contribution report, and audit log viewer.

**Architecture:** Next.js App Router under `(dashboard)/reports/`, server-side data aggregation with Prisma, CSV export via server actions.

**Tech Stack:** Next.js 14 App Router, TypeScript strict, Prisma ORM, Tailwind CSS

---

## File Structure

```
apps/web/app/(dashboard)/reports/
├── page.tsx                          # Reports index
├── payroll-summary/page.tsx          # Payroll summary report
├── contributions/page.tsx            # Contributions report
├── labor-cost/page.tsx               # Labor cost report
└── audit-log/page.tsx                # Audit log viewer

apps/web/lib/actions/reports.ts       # Export actions (CSV download)
```

---

### Task 1: Reports Index Page

- [ ] **Step 1: Create reports index**

```tsx
// apps/web/app/(dashboard)/reports/page.tsx
import Link from 'next/link'

const REPORTS = [
  { href: '/reports/payroll-summary', title: 'Payroll Summary', description: 'Net pay, gross pay, and deductions per period', icon: '📊' },
  { href: '/reports/contributions', title: 'Contributions Report', description: 'SSS, PhilHealth, CPF, NI, and other statutory contributions', icon: '🏛️' },
  { href: '/reports/labor-cost', title: 'Labor Cost', description: 'Total employer cost including contributions per employee', icon: '💰' },
  { href: '/reports/audit-log', title: 'Audit Log', description: 'Full history of all system changes', icon: '📋' },
]

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Reports</h1>
        <p className="mt-1 text-sm text-gray-500">Export and analyze payroll data</p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        {REPORTS.map(report => (
          <Link key={report.href} href={report.href}
            className="bg-white rounded-lg border border-gray-200 p-6 hover:border-blue-300 hover:shadow-sm transition-all">
            <span className="text-3xl">{report.icon}</span>
            <h2 className="mt-3 text-base font-medium text-gray-900">{report.title}</h2>
            <p className="mt-1 text-sm text-gray-500">{report.description}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}
```

---

### Task 2: Payroll Summary Report

- [ ] **Step 1: Create payroll summary page**

```tsx
// apps/web/app/(dashboard)/reports/payroll-summary/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'

export default async function PayrollSummaryPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const runs = await prisma.payrollRun.findMany({
    where: {
      payrollPeriod: { companyId: session.user.companyId },
      status: 'FINALIZED',
    },
    include: {
      payrollPeriod: { select: { startDate: true, endDate: true, frequency: true } },
      payrollEntries: {
        select: { grossPay: true, netPay: true, currency: true },
      },
    },
    orderBy: { finalizedAt: 'desc' },
    take: 12,
  })

  const summaries = runs.map(run => {
    const gross = run.payrollEntries.reduce((sum, e) => sum + Number(e.grossPay), 0)
    const net = run.payrollEntries.reduce((sum, e) => sum + Number(e.netPay), 0)
    const deductions = gross - net
    const currency = run.payrollEntries[0]?.currency ?? 'USD'
    return {
      id: run.id,
      period: `${new Date(run.payrollPeriod.startDate).toLocaleDateString()} – ${new Date(run.payrollPeriod.endDate).toLocaleDateString()}`,
      frequency: run.payrollPeriod.frequency,
      employees: run.payrollEntries.length,
      gross,
      net,
      deductions,
      currency,
    }
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Payroll Summary</h1>
          <p className="mt-1 text-sm text-gray-500">Last 12 finalized payroll runs</p>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Period</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Employees</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Gross Pay</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Deductions</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Net Pay</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {summaries.map(s => (
              <tr key={s.id}>
                <td className="px-6 py-4 text-sm text-gray-900">
                  {s.period}
                  <span className="ml-2 text-xs text-gray-400">{s.frequency}</span>
                </td>
                <td className="px-6 py-4 text-sm text-right text-gray-500">{s.employees}</td>
                <td className="px-6 py-4 text-sm text-right text-gray-900">{s.currency} {s.gross.toLocaleString()}</td>
                <td className="px-6 py-4 text-sm text-right text-red-600">-{s.currency} {s.deductions.toLocaleString()}</td>
                <td className="px-6 py-4 text-sm text-right font-semibold text-gray-900">{s.currency} {s.net.toLocaleString()}</td>
              </tr>
            ))}
            {summaries.length === 0 && (
              <tr><td colSpan={5} className="px-6 py-12 text-center text-sm text-gray-500">No finalized payroll runs yet.</td></tr>
            )}
          </tbody>
          {summaries.length > 0 && (
            <tfoot className="bg-gray-50 font-bold">
              <tr>
                <td className="px-6 py-3 text-sm text-gray-900">Total ({summaries.length} runs)</td>
                <td className="px-6 py-3 text-sm text-right text-gray-500">—</td>
                <td className="px-6 py-3 text-sm text-right text-gray-900">
                  {summaries[0]?.currency} {summaries.reduce((s, r) => s + r.gross, 0).toLocaleString()}
                </td>
                <td className="px-6 py-3 text-sm text-right text-red-600">
                  -{summaries[0]?.currency} {summaries.reduce((s, r) => s + r.deductions, 0).toLocaleString()}
                </td>
                <td className="px-6 py-3 text-sm text-right text-gray-900">
                  {summaries[0]?.currency} {summaries.reduce((s, r) => s + r.net, 0).toLocaleString()}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  )
}
```

---

### Task 3: Contributions Report

- [ ] **Step 1: Create contributions report page**

```tsx
// apps/web/app/(dashboard)/reports/contributions/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'

export default async function ContributionsReportPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  // Get contributions for the most recent finalized run
  const latestRun = await prisma.payrollRun.findFirst({
    where: {
      payrollPeriod: { companyId: session.user.companyId },
      status: 'FINALIZED',
    },
    include: {
      payrollPeriod: { select: { startDate: true, endDate: true } },
      payrollEntries: {
        include: {
          contributions: true,
          employee: { include: { profile: { select: { firstName: true, lastName: true } } } },
        },
      },
    },
    orderBy: { finalizedAt: 'desc' },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Contributions Report</h1>
        {latestRun && (
          <p className="mt-1 text-sm text-gray-500">
            Period: {new Date(latestRun.payrollPeriod.startDate).toLocaleDateString()} – {new Date(latestRun.payrollPeriod.endDate).toLocaleDateString()}
          </p>
        )}
      </div>

      {!latestRun ? (
        <div className="text-center py-12 bg-white rounded-lg border border-dashed border-gray-300">
          <p className="text-gray-500">No finalized payroll runs yet.</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Employee</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Employee Share</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Employer Share</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {latestRun.payrollEntries.flatMap(entry =>
                entry.contributions.map(c => {
                  const name = entry.employee.profile
                    ? `${entry.employee.profile.firstName} ${entry.employee.profile.lastName}`
                    : 'Unknown'
                  const empShare = Number(c.employeeShare)
                  const erShare = Number(c.employerShare)
                  return (
                    <tr key={c.id}>
                      <td className="px-6 py-4 text-sm text-gray-900">{name}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{c.contributionType}</td>
                      <td className="px-6 py-4 text-sm text-right text-gray-900">{empShare.toLocaleString()}</td>
                      <td className="px-6 py-4 text-sm text-right text-gray-900">{erShare.toLocaleString()}</td>
                      <td className="px-6 py-4 text-sm text-right font-medium text-gray-900">{(empShare + erShare).toLocaleString()}</td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
```

---

### Task 4: Audit Log Viewer

- [ ] **Step 1: Create audit log page**

```tsx
// apps/web/app/(dashboard)/reports/audit-log/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'

export default async function AuditLogPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const logs = await prisma.auditLog.findMany({
    where: { companyId: session.user.companyId },
    include: { user: { select: { email: true } } },
    orderBy: { createdAt: 'desc' },
    take: 100,
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Audit Log</h1>
        <p className="mt-1 text-sm text-gray-500">All system actions and changes</p>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Time</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Resource</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {logs.map(log => (
              <tr key={log.id}>
                <td className="px-6 py-4 text-xs text-gray-400 whitespace-nowrap">
                  {new Date(log.createdAt).toLocaleString()}
                </td>
                <td className="px-6 py-4 text-sm text-gray-700">{log.user?.email ?? 'System'}</td>
                <td className="px-6 py-4 text-sm text-gray-900 font-mono">{log.action}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{log.resourceType} • {log.resourceId?.slice(0, 8)}...</td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr><td colSpan={4} className="px-6 py-12 text-center text-sm text-gray-500">No audit logs yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
```

---

### Task 5: Labor Cost Report

- [ ] **Step 1: Create labor cost report**

```tsx
// apps/web/app/(dashboard)/reports/labor-cost/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'

export default async function LaborCostPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const latestRun = await prisma.payrollRun.findFirst({
    where: {
      payrollPeriod: { companyId: session.user.companyId },
      status: 'FINALIZED',
    },
    include: {
      payrollPeriod: { select: { startDate: true, endDate: true } },
      payrollEntries: {
        include: {
          contributions: { select: { employerShare: true } },
          employee: { include: { profile: { select: { firstName: true, lastName: true } } } },
        },
      },
    },
    orderBy: { finalizedAt: 'desc' },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Labor Cost Report</h1>
        {latestRun && (
          <p className="mt-1 text-sm text-gray-500">
            Period: {new Date(latestRun.payrollPeriod.startDate).toLocaleDateString()} – {new Date(latestRun.payrollPeriod.endDate).toLocaleDateString()}
          </p>
        )}
      </div>

      {!latestRun ? (
        <div className="text-center py-12 bg-white rounded-lg border border-dashed border-gray-300">
          <p className="text-gray-500">No finalized payroll runs yet.</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Employee</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Gross Pay</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Employer Contributions</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {latestRun.payrollEntries.map(entry => {
                const name = entry.employee.profile
                  ? `${entry.employee.profile.firstName} ${entry.employee.profile.lastName}`
                  : 'Unknown'
                const gross = Number(entry.grossPay)
                const erContribs = entry.contributions.reduce((sum, c) => sum + Number(c.employerShare), 0)
                const total = gross + erContribs
                return (
                  <tr key={entry.id}>
                    <td className="px-6 py-4 text-sm text-gray-900">{name}</td>
                    <td className="px-6 py-4 text-sm text-right text-gray-900">{gross.toLocaleString()}</td>
                    <td className="px-6 py-4 text-sm text-right text-gray-900">{erContribs.toLocaleString()}</td>
                    <td className="px-6 py-4 text-sm text-right font-bold text-gray-900">{total.toLocaleString()}</td>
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

---

### Task 6: Commit

- [ ] **Step 1: Commit all reports files**

```bash
git add apps/web/app/\(dashboard\)/reports
git commit -m "feat: add reports module with payroll summary, contributions, labor cost, and audit log"
```
