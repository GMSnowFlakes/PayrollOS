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
