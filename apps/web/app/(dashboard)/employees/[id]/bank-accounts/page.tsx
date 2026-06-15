import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect, notFound } from 'next/navigation'
import { addBankAccount } from '@/lib/actions/bank-accounts'

export default async function BankAccountsPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const employee = await prisma.employee.findFirst({
    where: { id: params.id, companyId: session.user.companyId, deletedAt: null },
    include: { bankAccounts: true },
  })

  if (!employee) notFound()

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-medium text-gray-900">Bank Accounts</h2>

      <form action={addBankAccount} className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <h3 className="text-sm font-medium text-gray-700">Add Bank Account</h3>
        <input type="hidden" name="employeeId" value={params.id} />
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600">Bank Name *</label>
            <input name="bankName" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">Account Number *</label>
            <input name="accountNumber" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">Account Name *</label>
            <input name="accountName" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm text-gray-600">
              <input type="checkbox" name="isPrimary" value="true" />
              Set as primary
            </label>
          </div>
        </div>
        <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">Add Account</button>
      </form>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Bank</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Account Number</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Account Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Primary</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {employee.bankAccounts.map(acc => (
              <tr key={acc.id}>
                <td className="px-6 py-4 text-sm text-gray-900">{acc.bankName}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{acc.accountNumber}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{acc.accountName}</td>
                <td className="px-6 py-4">
                  {acc.isPrimary && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">Primary</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
