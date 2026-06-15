'use client'

import { useState, useEffect } from 'react'
import { NotificationItem } from './notification-item'

interface Notification {
  id: string
  type: string
  title: string
  body: string | null
  link: string | null
  readAt: string | null
  createdAt: string
}

interface NotificationDropdownProps {
  onClose: () => void
  onUnreadChange: (count: number) => void
}

export function NotificationDropdown({ onClose, onUnreadChange }: NotificationDropdownProps) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/notifications?limit=15')
      .then(r => r.json())
      .then(data => {
        setNotifications(data.notifications ?? [])
        onUnreadChange(data.unreadCount ?? 0)
      })
      .finally(() => setLoading(false))
  }, [])

  const handleRead = async (id: string) => {
    await fetch(`/api/notifications/${id}/read`, { method: 'PATCH' })
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, readAt: new Date().toISOString() } : n))
    onUnreadChange(notifications.filter(n => !n.readAt && n.id !== id).length)
  }

  const handleReadAll = async () => {
    await fetch('/api/notifications/read-all', { method: 'PATCH' })
    setNotifications(prev => prev.map(n => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })))
    onUnreadChange(0)
  }

  return (
    <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-200 z-50 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <span className="text-sm font-semibold text-gray-900">Notifications</span>
        <button onClick={handleReadAll} className="text-xs text-blue-600 hover:text-blue-800">
          Mark all read
        </button>
      </div>

      <div className="max-h-96 overflow-y-auto divide-y divide-gray-100">
        {loading && (
          <div className="px-4 py-6 text-center text-sm text-gray-400">Loading...</div>
        )}
        {!loading && notifications.length === 0 && (
          <div className="px-4 py-8 text-center">
            <p className="text-sm text-gray-400">No notifications</p>
          </div>
        )}
        {notifications.map(n => (
          <NotificationItem key={n.id} {...n} onRead={handleRead} />
        ))}
      </div>

      <div className="px-4 py-2.5 border-t border-gray-100 bg-gray-50">
        <a href="/notifications" className="text-xs text-blue-600 hover:text-blue-800">
          View all notifications →
        </a>
      </div>
    </div>
  )
}
