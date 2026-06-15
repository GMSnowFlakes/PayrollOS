import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import { submitExpenseClaim } from '@/lib/actions/self-service'

const EXPENSE_CATEGORIES = ['Travel', 'Meals', 'Equipment', 'Software', 'Training', 'Communication', 'Other']

export default async function ExpensesPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const employee = await prisma.employee.findFirst({
    where: { userId: session.user.id, companyId: session.user.companyId },
    include: { expenseClaims: { orderBy: { createdAt: 'desc' }, take: 20 } },
  })

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-900">Expense Claims</h1>

      <form action={submitExpenseClaim} className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <h2 className="text-sm font-medium text-gray-700">Submit New Claim</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600">Category *</label>
            <select name="category" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm">
              {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">Amount *</label>
            <input name="amount" type="number" step="0.01" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">Currency *</label>
            <select name="currency" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm">
              {['PHP','USD','AUD','CAD','GBP','SGD'].map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">Description *</label>
            <input name="description" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
        </div>
        <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">Submit Claim</button>
      </form>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {employee?.expenseClaims.map(claim => (
              <tr key={claim.id}>
                <td className="px-6 py-4 text-sm text-gray-900">{claim.category}</td>
                <td className="px-6 py-4 text-sm text-gray-900">{claim.currency} {Number(claim.amount).toLocaleString()}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{claim.description}</td>
                <td className="px-6 py-4">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    claim.status === 'APPROVED' ? 'bg-green-100 text-green-700' :
                    claim.status === 'REJECTED' ? 'bg-red-100 text-red-700' :
                    'bg-yellow-100 text-yellow-700'
                  }`}>{claim.status}</span>
                </td>
              </tr>
            ))}
            {!employee?.expenseClaims.length && (
              <tr><td colSpan={4} className="px-6 py-8 text-center text-sm text-gray-500">No expense claims yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}