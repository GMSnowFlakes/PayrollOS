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
          const steps = (existing?.stepsJson as any[]) ?? []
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
