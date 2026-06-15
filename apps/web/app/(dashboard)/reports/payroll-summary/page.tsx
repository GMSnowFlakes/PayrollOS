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
