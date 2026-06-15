import { auth } from '@/auth'
import { redirect } from 'next/navigation'

export type UserRole =
  | 'SUPER_ADMIN'
  | 'RESELLER_ADMIN'
  | 'COMPANY_ADMIN'
  | 'HR_MANAGER'
  | 'PAYROLL_MANAGER'
  | 'ACCOUNTANT'
  | 'MANAGER'
  | 'EMPLOYEE'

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
