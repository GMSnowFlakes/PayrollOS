# Phase 11: Notifications Implementation Plan

> **For agentic workers:** Execute task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build in-app notification system with notification bell, unread count, mark-as-read, and notification preferences page.

**Architecture:** Prisma `Notification` model (already in schema), API routes for fetch/mark-read, React client component for bell UI.

**Tech Stack:** Next.js 14 App Router, TypeScript strict, Prisma ORM, Tailwind CSS

---

## File Structure

```
apps/web/app/api/notifications/
├── route.ts                    # GET list, POST create
└── [id]/read/route.ts          # PATCH mark as read

apps/web/app/api/notifications/read-all/route.ts

apps/web/components/notifications/
├── notification-bell.tsx       # Bell with unread count badge
├── notification-dropdown.tsx   # Dropdown panel
└── notification-item.tsx       # Single notification row

apps/web/app/(dashboard)/notifications/page.tsx  # Full notifications page
apps/web/app/(dashboard)/notifications/preferences/page.tsx
```

---

### Task 1: Notification API Routes

- [ ] **Step 1: Create GET + POST notifications route**

```ts
// apps/web/app/api/notifications/route.ts
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const unreadOnly = searchParams.get('unread') === 'true'
  const limit = parseInt(searchParams.get('limit') ?? '20')

  const notifications = await prisma.notification.findMany({
    where: {
      userId: session.user.id,
      ...(unreadOnly ? { readAt: null } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  })

  const unreadCount = await prisma.notification.count({
    where: { userId: session.user.id, readAt: null },
  })

  return NextResponse.json({ notifications, unreadCount })
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { userId, type, title, body: notifBody, link } = body

  const notification = await prisma.notification.create({
    data: {
      userId: userId ?? session.user.id,
      type: type ?? 'SYSTEM',
      title,
      body: notifBody,
      link,
    },
  })

  return NextResponse.json(notification, { status: 201 })
}
```

- [ ] **Step 2: Create mark-as-read route**

```ts
// apps/web/app/api/notifications/[id]/read/route.ts
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { NextResponse } from 'next/server'

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const notification = await prisma.notification.updateMany({
    where: { id: params.id, userId: session.user.id },
    data: { readAt: new Date() },
  })

  return NextResponse.json({ updated: notification.count })
}
```

- [ ] **Step 3: Create read-all route**

```ts
// apps/web/app/api/notifications/read-all/route.ts
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { NextResponse } from 'next/server'

export async function PATCH() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const result = await prisma.notification.updateMany({
    where: { userId: session.user.id, readAt: null },
    data: { readAt: new Date() },
  })

  return NextResponse.json({ updated: result.count })
}
```

---

### Task 2: Notification Components

- [ ] **Step 1: Create notification item component**

```tsx
// apps/web/components/notifications/notification-item.tsx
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
```

- [ ] **Step 2: Create notification dropdown component**

```tsx
// apps/web/components/notifications/notification-dropdown.tsx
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
```

- [ ] **Step 3: Create notification bell component**

```tsx
// apps/web/components/notifications/notification-bell.tsx
'use client'

import { useState, useEffect, useRef } from 'react'
import { BellIcon } from '@heroicons/react/24/outline'
import { NotificationDropdown } from './notification-dropdown'

export function NotificationBell() {
  const [unreadCount, setUnreadCount] = useState(0)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch('/api/notifications?unread=true&limit=0')
      .then(r => r.json())
      .then(data => setUnreadCount(data.unreadCount ?? 0))
  }, [])

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(prev => !prev)}
        className="relative p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
        aria-label="Notifications"
      >
        <BellIcon className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-4 h-4 text-xs font-bold text-white bg-red-500 rounded-full flex items-center justify-center leading-none">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <NotificationDropdown
          onClose={() => setOpen(false)}
          onUnreadChange={setUnreadCount}
        />
      )}
    </div>
  )
}
```

---

### Task 3: Full Notifications Page

- [ ] **Step 1: Create full notifications page**

```tsx
// apps/web/app/(dashboard)/notifications/page.tsx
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
```

---

### Task 4: Wire Bell Into TopBar

- [ ] **Step 1: Update TopBar to include NotificationBell**

Find the file `apps/web/components/layout/top-bar.tsx`. Add the NotificationBell import and include it in the right-side action area, before the user avatar/email section.

Replace the existing right-side content with:

```tsx
import { NotificationBell } from '@/components/notifications/notification-bell'

// Inside the TopBar component JSX, in the right-side flex area:
<div className="flex items-center gap-2">
  <NotificationBell />
  {/* existing user email/avatar section */}
</div>
```

---

### Task 5: Commit

- [ ] **Step 1: Commit all notification files**

```bash
git add apps/web/app/api/notifications apps/web/components/notifications apps/web/app/\(dashboard\)/notifications
git commit -m "feat: add in-app notification system with bell, dropdown, unread count, and mark-as-read"
```
