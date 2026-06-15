import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'

export default async function FilingsPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const filings = await prisma.complianceFiling.findMany({
    where: { companyId: session.user.companyId },
    orderBy: { createdAt: 'desc' },
    take: 50,
  })

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-900">Filing History</h1>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Filing Type</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Period</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Submitted</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filings.map(filing => (
              <tr key={filing.id}>
                <td className="px-6 py-4 text-sm font-medium text-gray-900">{filing.filingType}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{filing.period}</td>
                <td className="px-6 py-4">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    filing.status === 'SUBMITTED' ? 'bg-green-100 text-green-700' :
                    filing.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-gray-100 text-gray-600'
                  }`}>{filing.status}</span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">
                  {filing.submittedAt ? new Date(filing.submittedAt).toLocaleDateString() : '—'}
                </td>
              </tr>
            ))}
            {filings.length === 0 && (
              <tr><td colSpan={4} className="px-6 py-12 text-center text-sm text-gray-500">No filings recorded yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
