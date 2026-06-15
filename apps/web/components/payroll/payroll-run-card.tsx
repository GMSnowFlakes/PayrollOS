import Link from 'next/link'
import { PayrollStatusBadge } from './payroll-status-badge'

type PayrollRun = {
  id: string
  status: string
  createdAt: Date
  finalizedAt: Date | null
  payrollPeriod: {
    startDate: Date
    endDate: Date
    frequency: string
  }
  _count: { payrollEntries: number }
}

export function PayrollRunCard({ run }: { run: PayrollRun }) {
  const period = run.payrollPeriod
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-5 hover:shadow-sm transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-900">
            {new Date(period.startDate).toLocaleDateString()} – {new Date(period.endDate).toLocaleDateString()}
          </p>
          <p className="text-xs text-gray-500 mt-0.5">{period.frequency} • {run._count.payrollEntries} employees</p>
        </div>
        <div className="flex items-center gap-3">
          <PayrollStatusBadge status={run.status as any} />
          <Link href={`/payroll/${run.id}`} className="text-sm text-blue-600 hover:text-blue-800 font-medium">
            View →
          </Link>
        </div>
      </div>
      <p className="text-xs text-gray-400 mt-3">Created {new Date(run.createdAt).toLocaleString()}</p>
    </div>
  )
}
