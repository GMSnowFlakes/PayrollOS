import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import { requestLeave } from '@/lib/actions/leave'

export default async function RequestLeavePage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const leaveTypes = await prisma.leaveType.findMany({
    where: { companyId: session.user.companyId },
    orderBy: { name: 'asc' },
  })

  return (
    <div className="max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Request Leave</h1>
        <p className="mt-1 text-sm text-gray-500">Submit a leave request for approval</p>
      </div>

      <form action={requestLeave} className="bg-white rounded-lg border border-gray-200 p-6 space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700">Leave Type *</label>
          <select name="leaveTypeId" required className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">Select leave type...</option>
            {leaveTypes.map(lt => <option key={lt.id} value={lt.id}>{lt.name} ({lt.paid ? 'Paid' : 'Unpaid'})</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Start Date *</label>
            <input name="startDate" type="date" required className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">End Date *</label>
            <input name="endDate" type="date" required className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Reason (optional)</label>
          <textarea name="reason" rows={3} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div className="flex gap-3">
          <a href="/leave" className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</a>
          <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">Submit Request</button>
        </div>
      </form>
    </div>
  )
}
