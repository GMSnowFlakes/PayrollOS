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
