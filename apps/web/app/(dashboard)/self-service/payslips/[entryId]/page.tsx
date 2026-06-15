import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect, notFound } from 'next/navigation'

export default async function PayslipDetailPage({ params }: { params: { entryId: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const employee = await prisma.employee.findFirst({
    where: { userId: session.user.id, companyId: session.user.companyId },
  })
  if (!employee) notFound()

  const entry = await prisma.payrollEntry.findFirst({
    where: { id: params.entryId, employeeId: employee.id },
    include: {
      payrollRun: { include: { payrollPeriod: true } },
      lineItems: true,
      contributions: true,
      taxComputation: true,
    },
  })

  if (!entry) notFound()

  const period = entry.payrollRun.payrollPeriod
  const earnings = entry.lineItems.filter((li: any) => li.direction === 'ADDITION')
  const deductions = entry.lineItems.filter((li: any) => li.direction === 'DEDUCTION')

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">Payslip</h1>
        <span className="text-sm text-gray-500">
          {new Date(period.startDate).toLocaleDateString()} - {new Date(period.endDate).toLocaleDateString()}
        </span>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="px-6 py-3 bg-gray-50 border-b border-gray-200">
          <p className="text-sm font-medium text-gray-700">Earnings</p>
        </div>
        <table className="min-w-full divide-y divide-gray-100">
          <tbody>
            {earnings.map((item: any) => (
              <tr key={item.id}>
                <td className="px-6 py-3 text-sm text-gray-700">{item.label}</td>
                <td className="px-6 py-3 text-sm text-right text-gray-900">{entry.currency} {Number(item.amount).toLocaleString()}</td>
              </tr>
            ))}
            <tr className="bg-gray-50 font-medium">
              <td className="px-6 py-3 text-sm text-gray-900">Gross Pay</td>
              <td className="px-6 py-3 text-sm text-right text-gray-900">{entry.currency} {Number(entry.grossPay).toLocaleString()}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="px-6 py-3 bg-gray-50 border-b border-gray-200">
          <p className="text-sm font-medium text-gray-700">Deductions</p>
        </div>
        <table className="min-w-full divide-y divide-gray-100">
          <tbody>
            {entry.contributions.map((c: any) => (
              <tr key={c.id}>
                <td className="px-6 py-3 text-sm text-gray-700">{c.contributionType}</td>
                <td className="px-6 py-3 text-sm text-right text-red-600">-{entry.currency} {Number(c.employeeShare).toLocaleString()}</td>
              </tr>
            ))}
            {entry.taxComputation && (
              <tr>
                <td className="px-6 py-3 text-sm text-gray-700">Withholding Tax</td>
                <td className="px-6 py-3 text-sm text-right text-red-600">-{entry.currency} {Number((entry.taxComputation as any).taxWithheld).toLocaleString()}</td>
              </tr>
            )}
            {deductions.map((item: any) => (
              <tr key={item.id}>
                <td className="px-6 py-3 text-sm text-gray-700">{item.label}</td>
                <td className="px-6 py-3 text-sm text-right text-red-600">-{entry.currency} {Number(item.amount).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-blue-600 rounded-lg p-6 text-white">
        <p className="text-sm opacity-80">Net Pay</p>
        <p className="text-4xl font-bold mt-1">{entry.currency} {Number(entry.netPay).toLocaleString()}</p>
      </div>
    </div>
  )
}