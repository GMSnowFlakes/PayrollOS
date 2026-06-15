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

export default async function PaySchedulesPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const periods = await prisma.payrollPeriod.findMany({
    where: { companyId: session.user.companyId },
    orderBy: { startDate: 'desc' },
    take: 6,
  })

  const frequencies = [...new Set(periods.map(p => p.frequency))]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Settings</h1>
      </div>

      <div className="border-b border-gray-200">
        <nav className="-mb-px flex gap-6">
          {SETTING_TABS.map(tab => (
            <Link key={tab.href} href={tab.href}
              className={`border-b-2 pb-3 text-sm font-medium ${tab.href === '/settings/pay-schedules' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
              {tab.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6 max-w-lg space-y-4">
        <h2 className="text-sm font-medium text-gray-700">Active Pay Schedules</h2>

        {frequencies.length > 0 ? (
          <div className="space-y-2">
            {frequencies.map(freq => (
              <div key={freq} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-gray-900">{freq.replace(/_/g, '-')}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {periods.filter(p => p.frequency === freq).length} periods completed
                  </p>
                </div>
                <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">Active</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500">No pay schedules yet. Pay schedules are created automatically when you run payroll.</p>
        )}

        <div className="pt-3 border-t border-gray-100">
          <p className="text-xs text-gray-400">
            Pay schedules are determined by the frequency selected when initiating a payroll run.
          </p>
        </div>
      </div>

      {periods.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-6 py-3 border-b border-gray-200 bg-gray-50">
            <p className="text-sm font-medium text-gray-700">Recent Pay Periods</p>
          </div>
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Period</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Frequency</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {periods.map(period => (
                <tr key={period.id}>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {new Date(period.startDate).toLocaleDateString()} – {new Date(period.endDate).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">{period.frequency?.replace(/_/g, '-')}</td>
                  <td className="px-6 py-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      period.status === 'LOCKED' ? 'bg-yellow-100 text-yellow-700' :
                      period.status === 'CLOSED' ? 'bg-green-100 text-green-700' :
                      'bg-gray-100 text-gray-600'
                    }`}>{period.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
