# PayrollOS Global — Phase 3: Auth System & Dashboard UI Shell

> **For agentic workers:** Use superpowers:executing-plans to implement task-by-task.

**Goal:** Implement NextAuth.js v5 with all 8 roles, middleware route protection, and the full dashboard UI shell (sidebar, navigation, company switcher, layouts for all modules).

**Architecture:** NextAuth.js v5 with Prisma adapter. Session carries role+companyId+tenantId. Middleware enforces route-level RBAC. Dashboard uses Next.js App Router route groups with a persistent sidebar layout.

**Tech Stack:** NextAuth.js v5, @auth/prisma-adapter, Tailwind CSS, shadcn/ui, lucide-react

---

### Task 1: NextAuth.js v5 Setup

**Files:**
- Create: `apps/web/auth.ts`
- Create: `apps/web/app/api/auth/[...nextauth]/route.ts`
- Create: `apps/web/middleware.ts`
- Create: `apps/web/lib/auth.ts`

- [ ] **Step 1: Create auth.ts (NextAuth config)**

```typescript
// apps/web/auth.ts
import NextAuth from 'next-auth'
import { PrismaAdapter } from '@auth/prisma-adapter'
import Credentials from 'next-auth/providers/credentials'
import { prisma } from '@payrollos/db'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
})

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: 'jwt' },
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const parsed = credentialsSchema.safeParse(credentials)
        if (!parsed.success) return null

        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email, deletedAt: null },
        })
        if (!user || !user.hashedPassword) return null

        const valid = await bcrypt.compare(parsed.data.password, user.hashedPassword)
        if (!valid) return null

        return {
          id: user.id,
          email: user.email,
          role: user.role,
          companyId: user.companyId,
          resellerId: user.resellerId,
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as { role: string }).role
        token.companyId = (user as { companyId: string | null }).companyId
        token.resellerId = (user as { resellerId: string | null }).resellerId
      }
      return token
    },
    async session({ session, token }) {
      session.user.id = token.sub!
      session.user.role = token.role as string
      session.user.companyId = token.companyId as string | null
      session.user.resellerId = token.resellerId as string | null
      return session
    },
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
})
```

- [ ] **Step 2: Create NextAuth route handler**

```typescript
// apps/web/app/api/auth/[...nextauth]/route.ts
import { handlers } from '@/auth'
export const { GET, POST } = handlers
```

- [ ] **Step 3: Extend NextAuth types**

```typescript
// apps/web/types/next-auth.d.ts
import 'next-auth'

declare module 'next-auth' {
  interface User {
    role: string
    companyId: string | null
    resellerId: string | null
  }
  interface Session {
    user: User & {
      id: string
      role: string
      companyId: string | null
      resellerId: string | null
    }
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    role: string
    companyId: string | null
    resellerId: string | null
  }
}
```

- [ ] **Step 4: Create middleware for route protection**

```typescript
// apps/web/middleware.ts
import { auth } from '@/auth'
import { NextResponse } from 'next/server'

const PUBLIC_ROUTES = ['/login', '/register', '/forgot-password', '/api/auth']

const ROLE_ROUTE_MAP: Record<string, string[]> = {
  '/admin': ['SUPER_ADMIN'],
  '/reseller': ['SUPER_ADMIN', 'RESELLER_ADMIN'],
  '/payroll': ['SUPER_ADMIN', 'RESELLER_ADMIN', 'COMPANY_ADMIN', 'PAYROLL_MANAGER'],
  '/employees': ['SUPER_ADMIN', 'RESELLER_ADMIN', 'COMPANY_ADMIN', 'PAYROLL_MANAGER', 'HR_MANAGER'],
  '/reports': ['SUPER_ADMIN', 'RESELLER_ADMIN', 'COMPANY_ADMIN', 'PAYROLL_MANAGER', 'HR_MANAGER', 'ACCOUNTANT'],
  '/self-service': ['EMPLOYEE', 'MANAGER', 'HR_MANAGER', 'PAYROLL_MANAGER', 'COMPANY_ADMIN'],
}

export default auth(req => {
  const { pathname } = req.nextUrl

  if (PUBLIC_ROUTES.some(r => pathname.startsWith(r))) {
    return NextResponse.next()
  }

  if (!req.auth) {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  const role = req.auth.user.role
  for (const [route, allowedRoles] of Object.entries(ROLE_ROUTE_MAP)) {
    if (pathname.startsWith(route) && !allowedRoles.includes(role)) {
      return NextResponse.redirect(new URL('/unauthorized', req.url))
    }
  }

  return NextResponse.next()
})

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
```

- [ ] **Step 5: Create auth helpers**

```typescript
// apps/web/lib/auth.ts
import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import type { UserRole } from '@payrollos/db'

export async function requireAuth() {
  const session = await auth()
  if (!session) redirect('/login')
  return session
}

export async function requireRole(allowedRoles: UserRole[]) {
  const session = await requireAuth()
  if (!allowedRoles.includes(session.user.role as UserRole)) {
    redirect('/unauthorized')
  }
  return session
}

export async function requireCompany() {
  const session = await requireAuth()
  if (!session.user.companyId) redirect('/setup')
  return session as typeof session & { user: { companyId: string } }
}
```

- [ ] **Step 6: Commit**

```bash
git add apps/web/auth.ts apps/web/app/api apps/web/middleware.ts apps/web/lib apps/web/types
git commit -m "feat(auth): add NextAuth.js v5 with RBAC middleware and all 8 roles"
```

---

### Task 2: Login Page

**Files:**
- Create: `apps/web/app/(auth)/login/page.tsx`
- Create: `apps/web/app/(auth)/layout.tsx`
- Create: `apps/web/components/auth/login-form.tsx`

- [ ] **Step 1: Create auth layout**

```typescript
// apps/web/app/(auth)/layout.tsx
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-slate-900">PayrollOS Global</h1>
          <p className="text-slate-500 text-sm mt-1">Modern payroll for teams worldwide</p>
        </div>
        {children}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create login form component**

```typescript
// apps/web/components/auth/login-form.tsx
'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const schema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password required'),
})

type FormData = z.infer<typeof schema>

export function LoginForm() {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  async function onSubmit(data: FormData) {
    setError(null)
    const result = await signIn('credentials', {
      email: data.email,
      password: data.password,
      redirect: false,
    })
    if (result?.error) {
      setError('Invalid email or password')
      return
    }
    router.push('/dashboard')
    router.refresh()
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
      <h2 className="text-lg font-semibold text-slate-900 mb-6">Sign in to your account</h2>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
          <input
            {...register('email')}
            type="email"
            autoComplete="email"
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="you@company.com"
          />
          {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
          <input
            {...register('password')}
            type="password"
            autoComplete="current-password"
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
        </div>
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium py-2.5 px-4 rounded-lg text-sm transition-colors"
        >
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  )
}
```

- [ ] **Step 3: Create login page**

```typescript
// apps/web/app/(auth)/login/page.tsx
import { LoginForm } from '@/components/auth/login-form'

export default function LoginPage() {
  return <LoginForm />
}
```

- [ ] **Step 4: Commit**

```bash
git add apps/web/app/\(auth\) apps/web/components/auth
git commit -m "feat(ui): add login page with credentials form and error handling"
```

---

### Task 3: Dashboard Shell (Sidebar + Layout)

**Files:**
- Create: `apps/web/app/(dashboard)/layout.tsx`
- Create: `apps/web/components/layout/sidebar.tsx`
- Create: `apps/web/components/layout/top-bar.tsx`
- Create: `apps/web/components/layout/company-switcher.tsx`
- Create: `apps/web/app/(dashboard)/dashboard/page.tsx`

- [ ] **Step 1: Create sidebar navigation**

```typescript
// apps/web/components/layout/sidebar.tsx
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Users, DollarSign, Clock, FileText,
  CheckSquare, Briefcase, LogOut, Settings, BarChart3,
  ShieldCheck, Receipt, Building2, CreditCard, UserPlus,
  UserMinus, ChevronRight,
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
  { href: '/settings', label: 'Settings', icon: Settings },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="w-64 h-screen bg-slate-900 flex flex-col fixed left-0 top-0 z-30">
      <div className="p-5 border-b border-slate-800">
        <span className="text-white font-bold text-lg tracking-tight">PayrollOS</span>
        <span className="text-blue-400 text-xs font-medium ml-1.5">Global</span>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href))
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
              <Icon size={16} />
              {label}
              {active && <ChevronRight size={14} className="ml-auto" />}
            </Link>
          )
        })}
      </nav>

      <div className="p-3 border-t border-slate-800">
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
```

- [ ] **Step 2: Create top bar with company switcher**

```typescript
// apps/web/components/layout/top-bar.tsx
import { auth } from '@/auth'
import { Bell } from 'lucide-react'

export async function TopBar() {
  const session = await auth()

  return (
    <header className="h-14 border-b border-slate-200 bg-white flex items-center justify-between px-6 fixed top-0 left-64 right-0 z-20">
      <div className="flex items-center gap-3">
        <span className="text-sm text-slate-500">
          Welcome back, <span className="font-medium text-slate-900">{session?.user.email}</span>
        </span>
      </div>
      <div className="flex items-center gap-3">
        <button className="relative p-2 rounded-lg hover:bg-slate-100 transition-colors">
          <Bell size={18} className="text-slate-500" />
        </button>
        <div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold">
          {session?.user.email?.[0]?.toUpperCase() ?? 'U'}
        </div>
      </div>
    </header>
  )
}
```

- [ ] **Step 3: Create dashboard layout**

```typescript
// apps/web/app/(dashboard)/layout.tsx
import { Sidebar } from '@/components/layout/sidebar'
import { TopBar } from '@/components/layout/top-bar'
import { requireAuth } from '@/lib/auth'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await requireAuth()

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar />
      <TopBar />
      <main className="ml-64 mt-14 p-6 min-h-[calc(100vh-3.5rem)]">
        {children}
      </main>
    </div>
  )
}
```

- [ ] **Step 4: Create dashboard home page**

```typescript
// apps/web/app/(dashboard)/dashboard/page.tsx
import { requireCompany } from '@/lib/auth'
import { prisma } from '@payrollos/db'

export default async function DashboardPage() {
  const session = await requireCompany()

  const [employeeCount, pendingApprovals] = await Promise.all([
    prisma.employee.count({ where: { companyId: session.user.companyId, status: 'ACTIVE', deletedAt: null } }),
    prisma.approvalRequest.count({ where: {
      workflow: { companyId: session.user.companyId },
      status: 'PENDING',
    }}),
  ])

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <StatCard label="Active Employees" value={employeeCount.toString()} />
        <StatCard label="Pending Approvals" value={pendingApprovals.toString()} />
        <StatCard label="Next Payroll" value="Jun 30" />
        <StatCard label="Compliance Status" value="Good" color="green" />
      </div>
    </div>
  )
}

function StatCard({ label, value, color = 'blue' }: { label: string; value: string; color?: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <p className="text-sm text-slate-500 mb-2">{label}</p>
      <p className={`text-2xl font-bold ${color === 'green' ? 'text-green-600' : 'text-slate-900'}`}>
        {value}
      </p>
    </div>
  )
}
```

- [ ] **Step 5: Add placeholder pages for all modules**

```bash
for dir in payroll employees time leave onboarding offboarding self-service approvals expenses documents reports analytics compliance settings; do
  mkdir -p "apps/web/app/(dashboard)/$dir"
  echo "export default function Page() { return <div className='text-slate-900 font-semibold text-xl'>${dir^} — Coming Soon</div> }" > "apps/web/app/(dashboard)/$dir/page.tsx"
done
```

- [ ] **Step 6: Commit**

```bash
git add apps/web/app/\(dashboard\) apps/web/components/layout
git commit -m "feat(ui): add dashboard shell with sidebar, top bar, and all module route placeholders"
```
