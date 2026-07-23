import { auth } from '@/auth'
import { NextResponse } from 'next/server'

const PUBLIC_ROUTES = ['/login', '/register', '/forgot-password', '/api/auth']

const ROLE_ROUTE_MAP: Record<string, string[]> = {
  '/admin': ['SUPER_ADMIN'],
  '/reseller': ['SUPER_ADMIN', 'RESELLER_ADMIN'],
  '/payroll': ['SUPER_ADMIN', 'RESELLER_ADMIN', 'COMPANY_ADMIN', 'PAYROLL_MANAGER'],
  '/employees': ['SUPER_ADMIN', 'RESELLER_ADMIN', 'COMPANY_ADMIN', 'PAYROLL_MANAGER', 'HR_MANAGER'],
  '/reports': ['SUPER_ADMIN', 'RESELLER_ADMIN', 'COMPANY_ADMIN', 'PAYROLL_MANAGER', 'HR_MANAGER', 'ACCOUNTANT'],
  '/analytics': ['SUPER_ADMIN', 'RESELLER_ADMIN', 'COMPANY_ADMIN', 'PAYROLL_MANAGER', 'HR_MANAGER', 'ACCOUNTANT'],
  '/compliance': ['SUPER_ADMIN', 'RESELLER_ADMIN', 'COMPANY_ADMIN', 'PAYROLL_MANAGER'],
  '/settings': ['SUPER_ADMIN', 'RESELLER_ADMIN', 'COMPANY_ADMIN'],
  '/self-service': ['EMPLOYEE', 'MANAGER', 'HR_MANAGER', 'PAYROLL_MANAGER', 'COMPANY_ADMIN'],
}

export default auth(req => {
  const { pathname } = req.nextUrl

  if (PUBLIC_ROUTES.some(r => pathname.startsWith(r))) {
    return NextResponse.next()
  }

  if (!req.auth?.user?.role) {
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
