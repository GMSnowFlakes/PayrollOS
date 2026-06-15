'use client'

interface NotificationItemProps {
  id: string
  type: string
  title: string
  body: string | null
  link: string | null
  readAt: string | null
  createdAt: string
  onRead: (id: string) => void
}

export function NotificationItem({
  id, type, title, body, link, readAt, createdAt, onRead
}: NotificationItemProps) {
  const isUnread = !readAt
  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    return `${Math.floor(hrs / 24)}d ago`
  }

  const typeIcons: Record<string, string> = {
    PAYROLL: '💰',
    LEAVE: '📅',
    EXPENSE: '🧾',
    SYSTEM: '🔔',
    COMPLIANCE: '⚖️',
  }

  return (
    <div
      className={`flex items-start gap-3 px-4 py-3 cursor-pointer hover:bg-gray-50 transition-colors ${isUnread ? 'bg-blue-50/40' : ''}`}
      onClick={() => {
        if (isUnread) onRead(id)
        if (link) window.location.href = link
      }}
    >
      <span className="text-lg shrink-0 mt-0.5">{typeIcons[type] ?? '🔔'}</span>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className={`text-sm ${isUnread ? 'font-semibold text-gray-900' : 'font-medium text-gray-700'}`}>
            {title}
          </p>
          {isUnread && <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0 mt-1.5" />}
        </div>
        {body && <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{body}</p>}
        <p className="text-xs text-gray-400 mt-1">{timeAgo(createdAt)}</p>
      </div>
    </div>
  )
}
