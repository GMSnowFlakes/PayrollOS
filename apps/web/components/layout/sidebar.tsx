'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Users,
  DollarSign,
  Clock,
  FileText,
  CheckSquare,
  Briefcase,
  LogOut,
  Settings,
  BarChart3,
  ShieldCheck,
  Receipt,
  CreditCard,
  UserPlus,
  UserMinus,
  ChevronRight,
} from 'lucide-react'
import { clsx } from 'clsx'
import { signOut } from 'next-auth/react'

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/payroll', label: 'Payroll', icon: DollarSign },
  { href: '/employees', label: 'Employees', icon: Users },
  { href: '/time', label: 'Time & Attendance', icon: Clock },
  { href: '/leave', label: 'Leave', icon: FileText },
  { href: '/onboarding', label: 'Onboarding', icon: UserPlus },
  { href: '/offboarding', label: 'Offboarding', icon: UserMinus },
  { href: '/self-service', label: 'Self-Service', icon: CreditCard },
  { href: '/approvals', label: 'Approvals', icon: CheckSquare },
  { href: '/expenses', label: 'Expenses', icon: Receipt },
  { href: '/documents', label: 'Documents', icon: Briefcase },
  { href: '/reports', label: 'Reports', icon: BarChart3 },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/compliance', label: 'Compliance', icon: ShieldCheck },
]

const ADMIN_NAV_ITEMS = [
  { href: '/settings', label: 'Settings', icon: Settings },
]

export function Sidebar() {
  const pathname = usePathname()

  const isActive = (href: string) =>
    href === '/dashboard'
      ? pathname === href
      : pathname.startsWith(href)

  return (
    <aside className="w-64 h-screen bg-slate-900 flex flex-col fixed left-0 top-0 z-30">
      {/* Logo */}
      <div className="p-5 border-b border-slate-800 flex-shrink-0">
        <span className="text-white font-bold text-lg tracking-tight">PayrollOS</span>
        <span className="text-blue-400 text-xs font-medium ml-1.5">Global</span>
      </div>

      {/* Main Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(href)
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                active
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              )}
            >
              <Icon size={16} className="flex-shrink-0" />
              <span className="flex-1">{label}</span>
              {active && <ChevronRight size={14} />}
            </Link>
          )
        })}
      </nav>

      {/* Bottom: Admin items + Sign out */}
      <div className="flex-shrink-0 border-t border-slate-800 p-3 space-y-0.5">
        {ADMIN_NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(href)
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                active
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              )}
            >
              <Icon size={16} className="flex-shrink-0" />
              <span className="flex-1">{label}</span>
              {active && <ChevronRight size={14} />}
            </Link>
          )
        })}
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <LogOut size={16} />
          Sign out
        </button>
      </div>
    </aside>
  )
}
