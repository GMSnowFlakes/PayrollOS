import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'

export default async function NotificationsPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const notifications = await prisma.notification.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  })

  const typeIcons: Record<string, string> = {
    PAYROLL: '💰',
    LEAVE: '📅',
    EXPENSE: '🧾',
    SYSTEM: '🔔',
    COMPLIANCE: '⚖️',
  }

  const timeAgo = (dateStr: Date | string) => {
    const diff = Date.now() - new Date(dateStr).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    return `${Math.floor(hrs / 24)}d ago`
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Notifications</h1>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden divide-y divide-gray-100">
        {notifications.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-gray-400">No notifications yet</p>
          </div>
        ) : (
          notifications.map(n => (
            <div key={n.id} className={`flex items-start gap-4 px-6 py-4 ${!n.readAt ? 'bg-blue-50/40' : ''}`}>
              <span className="text-xl shrink-0">{typeIcons[n.type] ?? '🔔'}</span>
              <div className="flex-1">
                <div className="flex items-start justify-between">
                  <p className={`text-sm ${!n.readAt ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>{n.title}</p>
                  {!n.readAt && <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0 mt-1" />}
                </div>
                {n.body && <p className="text-sm text-gray-500 mt-0.5">{n.body}</p>}
                <p className="text-xs text-gray-400 mt-1">{timeAgo(n.createdAt)}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
