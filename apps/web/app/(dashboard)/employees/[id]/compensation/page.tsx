import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect, notFound } from 'next/navigation'
import { addCompensation } from '@/lib/actions/compensation'

export default async function CompensationPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const employee = await prisma.employee.findFirst({
    where: { id: params.id, companyId: session.user.companyId, deletedAt: null },
    include: {
      profile: { select: { firstName: true, lastName: true } },
      compensationHistory: { orderBy: { effectiveDate: 'desc' } },
    },
  })

  if (!employee) notFound()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium text-gray-900">Compensation History</h2>
      </div>

      {/* Add new compensation form */}
      <form action={addCompensation} className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <h3 className="text-sm font-medium text-gray-700">Add Compensation Record</h3>
        <input type="hidden" name="employeeId" value={params.id} />
        <div className="grid grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600">Effective Date *</label>
            <input name="effectiveDate" type="date" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">Base Salary *</label>
            <input name="baseSalary" type="number" step="0.01" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">Currency *</label>
            <select name="currency" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm">
              {['PHP','USD','AUD','CAD','GBP','SGD'].map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">Frequency *</label>
            <select name="payFrequency" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm">
              {['WEEKLY','BI_WEEKLY','SEMI_MONTHLY','MONTHLY'].map(f => <option key={f} value={f}>{f.replace('_','-')}</option>)}
            </select>
          </div>
        </div>
        <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">Add Record</button>
      </form>

      {/* History table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Effective Date</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Base Salary</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Currency</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Frequency</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {employee.compensationHistory.map((comp, i) => (
              <tr key={comp.id} className={i === 0 ? 'bg-blue-50' : ''}>
                <td className="px-6 py-4 text-sm text-gray-900">
                  {new Date(comp.effectiveDate).toLocaleDateString()}
                  {i === 0 && <span className="ml-2 text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">Current</span>}
                </td>
                <td className="px-6 py-4 text-sm text-gray-900">{Number(comp.baseSalary).toLocaleString()}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{comp.currency}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{comp.payFrequency?.replace('_', '-')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
