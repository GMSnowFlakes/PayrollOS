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
