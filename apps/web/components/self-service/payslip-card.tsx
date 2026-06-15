import Link from 'next/link'

type PayrollEntry = {
  id: string
  grossPay: string | number
  netPay: string | number
  currency: string
  payrollRun: {
    status: string
    payrollPeriod: { startDate: Date; endDate: Date }
  }
}

export function PayslipCard({ entry }: { entry: PayrollEntry }) {
  const period = entry.payrollRun.payrollPeriod
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-5 flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-gray-900">
          {new Date(period.startDate).toLocaleDateString()} – {new Date(period.endDate).toLocaleDateString()}
        </p>
        <p className="text-xs text-gray-500 mt-0.5">
          Gross: {entry.currency} {Number(entry.grossPay).toLocaleString()} •
          Net: {entry.currency} {Number(entry.netPay).toLocaleString()}
        </p>
      </div>
      <Link href={`/self-service/payslips/${entry.id}`}
        className="text-sm text-blue-600 hover:text-blue-800 font-medium">
        View →
      </Link>
    </div>
  )
}
