import Link from 'next/link'

const REPORTS = [
  { href: '/reports/payroll-summary', title: 'Payroll Summary', description: 'Net pay, gross pay, and deductions per period', icon: '📊' },
  { href: '/reports/contributions', title: 'Contributions Report', description: 'SSS, PhilHealth, CPF, NI, and other statutory contributions', icon: '🏛️' },
  { href: '/reports/labor-cost', title: 'Labor Cost', description: 'Total employer cost including contributions per employee', icon: '💰' },
  { href: '/reports/audit-log', title: 'Audit Log', description: 'Full history of all system changes', icon: '📋' },
]

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Reports</h1>
        <p className="mt-1 text-sm text-gray-500">Export and analyze payroll data</p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        {REPORTS.map(report => (
          <Link key={report.href} href={report.href}
            className="bg-white rounded-lg border border-gray-200 p-6 hover:border-blue-300 hover:shadow-sm transition-all">
            <span className="text-3xl">{report.icon}</span>
            <h2 className="mt-3 text-base font-medium text-gray-900">{report.title}</h2>
            <p className="mt-1 text-sm text-gray-500">{report.description}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}
