# Compliance Health Dashboard Implementation Plan

> **For agentic workers:** Execute task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the compliance health dashboard — filing deadlines, missing government ID warnings, compliance pack version status, and quick-links to filing reports.

**Architecture:** Next.js App Router under `(dashboard)/compliance/`, data fetched from DB + compliance pack interface's `getFilingDeadlines()`.

**Tech Stack:** Next.js 14 App Router, TypeScript strict, Prisma ORM, Tailwind CSS

---

## File Structure

```
apps/web/app/(dashboard)/compliance/
├── page.tsx                          # Compliance health dashboard
└── filings/page.tsx                  # Filing history list

apps/web/components/compliance/
├── compliance-health-card.tsx        # Health check card
├── filing-deadline-item.tsx          # Upcoming deadline item
└── missing-data-alert.tsx            # Warning for missing employee data
```

---

### Task 1: Compliance Health Cards

- [ ] **Step 1: Create health card component**

```tsx
// apps/web/components/compliance/compliance-health-card.tsx
type HealthStatus = 'ok' | 'warning' | 'error'

type ComplianceHealthCardProps = {
  title: string
  value: string | number
  status: HealthStatus
  description: string
}

const STATUS_STYLES: Record<HealthStatus, { border: string; icon: string }> = {
  ok:      { border: 'border-green-200',  icon: '✅' },
  warning: { border: 'border-yellow-300', icon: '⚠️' },
  error:   { border: 'border-red-300',    icon: '❌' },
}

export function ComplianceHealthCard({ title, value, status, description }: ComplianceHealthCardProps) {
  const styles = STATUS_STYLES[status]
  return (
    <div className={`bg-white rounded-lg border-2 ${styles.border} p-5`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="mt-1 text-2xl font-bold text-gray-900">{value}</p>
          <p className="mt-1 text-xs text-gray-500">{description}</p>
        </div>
        <span className="text-xl">{styles.icon}</span>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create filing deadline item**

```tsx
// apps/web/components/compliance/filing-deadline-item.tsx
type FilingDeadlineItemProps = {
  filingType: string
  dueDate: Date
  description: string
}

export function FilingDeadlineItem({ filingType, dueDate, description }: FilingDeadlineItemProps) {
  const now = new Date()
  const daysUntil = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  const isUrgent = daysUntil <= 7
  const isOverdue = daysUntil < 0

  return (
    <div className={`flex items-center justify-between p-4 rounded-lg border ${
      isOverdue ? 'border-red-200 bg-red-50' :
      isUrgent  ? 'border-yellow-200 bg-yellow-50' :
      'border-gray-200 bg-white'
    }`}>
      <div>
        <p className="text-sm font-medium text-gray-900">{filingType}</p>
        <p className="text-xs text-gray-500 mt-0.5">{description}</p>
      </div>
      <div className="text-right">
        <p className={`text-sm font-semibold ${isOverdue ? 'text-red-600' : isUrgent ? 'text-yellow-600' : 'text-gray-700'}`}>
          {dueDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
        </p>
        <p className={`text-xs mt-0.5 ${isOverdue ? 'text-red-500' : isUrgent ? 'text-yellow-500' : 'text-gray-400'}`}>
          {isOverdue ? `${Math.abs(daysUntil)}d overdue` : daysUntil === 0 ? 'Due today' : `in ${daysUntil}d`}
        </p>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Create missing data alert**

```tsx
// apps/web/components/compliance/missing-data-alert.tsx
import Link from 'next/link'

type MissingDataAlertProps = {
  employeeName: string
  employeeId: string
  missingFields: string[]
}

export function MissingDataAlert({ employeeName, employeeId, missingFields }: MissingDataAlertProps) {
  return (
    <div className="flex items-center justify-between p-4 bg-orange-50 border border-orange-200 rounded-lg">
      <div>
        <p className="text-sm font-medium text-gray-900">{employeeName}</p>
        <p className="text-xs text-orange-600 mt-0.5">Missing: {missingFields.join(', ')}</p>
      </div>
      <Link href={`/employees/${employeeId}`} className="text-xs text-blue-600 hover:text-blue-800 font-medium">
        Fix →
      </Link>
    </div>
  )
}
```

---

### Task 2: Compliance Dashboard Main Page

- [ ] **Step 1: Create compliance dashboard**

```tsx
// apps/web/app/(dashboard)/compliance/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ComplianceHealthCard } from '@/components/compliance/compliance-health-card'
import { FilingDeadlineItem } from '@/components/compliance/filing-deadline-item'
import { MissingDataAlert } from '@/components/compliance/missing-data-alert'

// Filing deadlines per country (static 2025 data)
const FILING_DEADLINES: Record<string, Array<{ filingType: string; month: number; day: number; description: string }>> = {
  PH: [
    { filingType: 'BIR 1601-C', month: 1, day: 10, description: 'Monthly withholding tax remittance' },
    { filingType: 'SSS R-5', month: 1, day: 31, description: 'Monthly SSS contribution' },
    { filingType: 'PhilHealth RF-1', month: 1, day: 15, description: 'Monthly PhilHealth contribution' },
    { filingType: 'Pag-IBIG M1-1', month: 1, day: 15, description: 'Monthly Pag-IBIG contribution' },
    { filingType: 'BIR 2316', month: 2, day: 28, description: 'Annual certificate of compensation' },
    { filingType: 'BIR 1604-C', month: 3, day: 31, description: 'Annual withholding tax return' },
  ],
  US: [
    { filingType: 'Form 941', month: 1, day: 31, description: 'Quarterly payroll tax return (Q4)' },
    { filingType: 'Form W-2', month: 1, day: 31, description: 'Annual wage and tax statement' },
    { filingType: 'Form 941', month: 4, day: 30, description: 'Quarterly payroll tax return (Q1)' },
    { filingType: 'Form 941', month: 7, day: 31, description: 'Quarterly payroll tax return (Q2)' },
    { filingType: 'Form 941', month: 10, day: 31, description: 'Quarterly payroll tax return (Q3)' },
  ],
  AU: [
    { filingType: 'STP Phase 2', month: 7, day: 14, description: 'EOFY STP finalisation' },
    { filingType: 'BAS Monthly', month: 1, day: 21, description: 'Monthly BAS lodgement' },
    { filingType: 'Super Guarantee', month: 1, day: 28, description: 'Q1 super contributions due' },
  ],
  CA: [
    { filingType: 'T4 Slips', month: 2, day: 28, description: 'Annual T4 filing with CRA' },
    { filingType: 'Payroll Remittance', month: 1, day: 15, description: 'Monthly source deduction remittance' },
  ],
  GB: [
    { filingType: 'RTI FPS', month: 1, day: 19, description: 'Full Payment Submission (monthly)' },
    { filingType: 'P60', month: 6, day: 1, description: 'Annual P60 to employees' },
    { filingType: 'P11D', month: 7, day: 6, description: 'Expenses and benefits report' },
  ],
  SG: [
    { filingType: 'IR8A', month: 3, day: 1, description: 'Annual income reporting to IRAS' },
    { filingType: 'CPF Monthly', month: 1, day: 14, description: 'Monthly CPF contribution' },
  ],
}

export default async function CompliancePage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const company = await prisma.company.findUnique({
    where: { id: session.user.companyId },
    select: { countryCode: true, compliancePackVersion: true },
  })

  const [totalEmployees, employeesWithSSS, employeesWithBank, totalActiveEmployees, recentRun] = await Promise.all([
    prisma.employee.count({ where: { companyId: session.user.companyId, deletedAt: null } }),
    prisma.governmentId.count({ where: { employee: { companyId: session.user.companyId } } }),
    prisma.bankAccount.count({ where: { employee: { companyId: session.user.companyId } }, }),
    prisma.employee.count({ where: { companyId: session.user.companyId, status: 'ACTIVE', deletedAt: null } }),
    prisma.payrollRun.findFirst({
      where: { payrollPeriod: { companyId: session.user.companyId }, status: 'FINALIZED' },
      orderBy: { finalizedAt: 'desc' },
    }),
  ])

  // Find employees missing gov IDs
  const employeesMissingIds = await prisma.employee.findMany({
    where: {
      companyId: session.user.companyId,
      status: 'ACTIVE',
      deletedAt: null,
      governmentIds: { none: {} },
    },
    include: { profile: { select: { firstName: true, lastName: true } } },
    take: 5,
  })

  const employeesMissingBanks = await prisma.employee.findMany({
    where: {
      companyId: session.user.companyId,
      status: 'ACTIVE',
      deletedAt: null,
      bankAccounts: { none: {} },
    },
    include: { profile: { select: { firstName: true, lastName: true } } },
    take: 5,
  })

  const countryCode = company?.countryCode ?? 'PH'
  const deadlineTemplates = FILING_DEADLINES[countryCode] ?? []
  const now = new Date()
  const upcomingDeadlines = deadlineTemplates
    .map(d => {
      const dueDate = new Date(now.getFullYear(), d.month - 1, d.day)
      if (dueDate < now) dueDate.setFullYear(dueDate.getFullYear() + 1)
      return { ...d, dueDate }
    })
    .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime())
    .slice(0, 5)

  const govIdCoverage = totalEmployees > 0 ? Math.round((employeesWithSSS / totalEmployees) * 100) : 100
  const bankCoverage = totalEmployees > 0 ? Math.round((employeesWithBank / totalEmployees) * 100) : 100

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Compliance</h1>
        <p className="mt-1 text-sm text-gray-500">
          {countryCode} • Pack version: {company?.compliancePackVersion ?? 'latest'}
        </p>
      </div>

      {/* Health cards */}
      <div className="grid grid-cols-4 gap-4">
        <ComplianceHealthCard
          title="Active Employees"
          value={totalActiveEmployees}
          status="ok"
          description="Ready for payroll"
        />
        <ComplianceHealthCard
          title="Gov ID Coverage"
          value={`${govIdCoverage}%`}
          status={govIdCoverage === 100 ? 'ok' : govIdCoverage >= 80 ? 'warning' : 'error'}
          description={`${employeesMissingIds.length} employees missing IDs`}
        />
        <ComplianceHealthCard
          title="Bank Account Coverage"
          value={`${bankCoverage}%`}
          status={bankCoverage === 100 ? 'ok' : bankCoverage >= 80 ? 'warning' : 'error'}
          description={`${employeesMissingBanks.length} employees missing bank details`}
        />
        <ComplianceHealthCard
          title="Last Payroll Run"
          value={recentRun ? new Date(recentRun.finalizedAt!).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Never'}
          status={recentRun ? 'ok' : 'warning'}
          description={recentRun ? 'Finalized' : 'No completed runs'}
        />
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Upcoming deadlines */}
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-gray-700">Upcoming Filing Deadlines</h2>
          {upcomingDeadlines.map((d, i) => (
            <FilingDeadlineItem
              key={i}
              filingType={d.filingType}
              dueDate={d.dueDate}
              description={d.description}
            />
          ))}
          <Link href="/reports" className="block text-sm text-blue-600 hover:text-blue-800 text-center pt-2">
            View filing reports →
          </Link>
        </div>

        {/* Missing data alerts */}
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-gray-700">
            Missing Data Alerts
            {(employeesMissingIds.length + employeesMissingBanks.length) > 0 && (
              <span className="ml-2 text-xs bg-red-100 text-red-600 px-1.5 py-0.5 rounded">
                {employeesMissingIds.length + employeesMissingBanks.length}
              </span>
            )}
          </h2>
          {employeesMissingIds.map(emp => (
            <MissingDataAlert
              key={emp.id}
              employeeId={emp.id}
              employeeName={emp.profile ? `${emp.profile.firstName} ${emp.profile.lastName}` : 'Unknown'}
              missingFields={['Government ID']}
            />
          ))}
          {employeesMissingBanks.map(emp => (
            <MissingDataAlert
              key={emp.id}
              employeeId={emp.id}
              employeeName={emp.profile ? `${emp.profile.firstName} ${emp.profile.lastName}` : 'Unknown'}
              missingFields={['Bank Account']}
            />
          ))}
          {employeesMissingIds.length === 0 && employeesMissingBanks.length === 0 && (
            <div className="text-center py-8 bg-green-50 rounded-lg border border-green-200">
              <p className="text-sm text-green-700">✅ All employee records are complete</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
```

---

### Task 3: Filing History Page

- [ ] **Step 1: Create filing history page**

```tsx
// apps/web/app/(dashboard)/compliance/filings/page.tsx
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'

export default async function FilingsPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const filings = await prisma.complianceFiling.findMany({
    where: { companyId: session.user.companyId },
    orderBy: { createdAt: 'desc' },
    take: 50,
  })

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-900">Filing History</h1>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Filing Type</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Period</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Submitted</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filings.map(filing => (
              <tr key={filing.id}>
                <td className="px-6 py-4 text-sm font-medium text-gray-900">{filing.filingType}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{filing.period}</td>
                <td className="px-6 py-4">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    filing.status === 'SUBMITTED' ? 'bg-green-100 text-green-700' :
                    filing.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-gray-100 text-gray-600'
                  }`}>{filing.status}</span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">
                  {filing.submittedAt ? new Date(filing.submittedAt).toLocaleDateString() : '—'}
                </td>
              </tr>
            ))}
            {filings.length === 0 && (
              <tr><td colSpan={4} className="px-6 py-12 text-center text-sm text-gray-500">No filings recorded yet.</td></tr>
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

- [ ] **Step 1: Commit all compliance dashboard files**

```bash
git add apps/web/app/\(dashboard\)/compliance apps/web/components/compliance
git commit -m "feat: add compliance health dashboard with filing deadlines, missing data alerts, and filing history"
```
