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
