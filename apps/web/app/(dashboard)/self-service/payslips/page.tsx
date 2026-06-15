import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import { PayslipCard } from '@/components/self-service/payslip-card'

export default async function PayslipsPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const employee = await prisma.employee.findFirst({
    where: { userId: session.user.id, companyId: session.user.companyId },
  })

  if (!employee) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No employee record linked to your account.</p>
      </div>
    )
  }

  const entries = await prisma.payrollEntry.findMany({
    where: { employeeId: employee.id },
    include: {
      payrollRun: {
        include: { payrollPeriod: { select: { startDate: true, endDate: true } } },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-900">My Payslips</h1>
      {entries.length > 0 ? (
        <div className="space-y-3">
          {entries.map(entry => <PayslipCard key={entry.id} entry={entry as any} />)}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-lg border border-dashed border-gray-300">
          <p className="text-gray-500">No payslips yet.</p>
        </div>
      )}
    </div>
  )
}
