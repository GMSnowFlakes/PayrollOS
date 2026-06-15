import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import { createLeaveType } from '@/lib/actions/leave'

export default async function LeaveTypesPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const leaveTypes = await prisma.leaveType.findMany({
    where: { companyId: session.user.companyId },
    orderBy: { name: 'asc' },
  })

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-900">Leave Types</h1>

      <form action={createLeaveType} className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <h2 className="text-sm font-medium text-gray-700">Add Leave Type</h2>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600">Name *</label>
            <input name="name" required placeholder="Annual Leave" className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">Days Per Year *</label>
            <input name="daysPerYear" type="number" required placeholder="15" className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm text-gray-600">
              <input type="checkbox" name="paid" value="true" defaultChecked />
              Paid leave
            </label>
          </div>
        </div>
        <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">Add Type</button>
      </form>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Paid</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Days/Year</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {leaveTypes.map(lt => (
              <tr key={lt.id}>
                <td className="px-6 py-4 text-sm font-medium text-gray-900">{lt.name}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{lt.paid ? 'Yes' : 'No'}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{(lt.accrualRules as any)?.daysPerYear ?? '—'}</td>
              </tr>
            ))}
            {leaveTypes.length === 0 && (
              <tr><td colSpan={3} className="px-6 py-8 text-center text-sm text-gray-500">No leave types configured.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
