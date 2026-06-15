import { auth } from '@/auth'
import { Bell } from 'lucide-react'

export async function TopBar() {
  const session = await auth()
  const email = session?.user.email ?? ''
  const initial = email[0]?.toUpperCase() ?? 'U'

  return (
    <header className="h-14 border-b border-slate-200 bg-white flex items-center justify-between px-6 fixed top-0 left-64 right-0 z-20">
      <div className="flex items-center gap-3">
        <span className="text-sm text-slate-500">
          Welcome back,{' '}
          <span className="font-medium text-slate-900">{email}</span>
        </span>
      </div>
      <div className="flex items-center gap-3">
        <button className="relative p-2 rounded-lg hover:bg-slate-100 transition-colors" aria-label="Notifications">
          <Bell size={18} className="text-slate-500" />
        </button>
        <div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold">
          {initial}
        </div>
      </div>
    </header>
  )
}
