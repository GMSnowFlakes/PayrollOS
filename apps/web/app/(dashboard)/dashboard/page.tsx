import { requireAuth } from '@/lib/auth'

export default async function DashboardPage() {
  const session = await requireAuth()

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-2">Dashboard</h1>
      <p className="text-slate-500 text-sm mb-6">
        Signed in as <span className="font-medium">{session.user.email}</span> &middot; Role:{' '}
        <span className="font-medium">{session.user.role}</span>
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <StatCard label="Active Employees" value="—" />
        <StatCard label="Pending Approvals" value="—" />
        <StatCard label="Next Payroll" value="Jun 30" />
        <StatCard label="Compliance Status" value="Good" color="green" />
      </div>
    </div>
  )
}

function StatCard({
  label,
  value,
  color = 'blue',
}: {
  label: string
  value: string
  color?: 'blue' | 'green'
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <p className="text-sm text-slate-500 mb-2">{label}</p>
      <p
        className={`text-2xl font-bold ${color === 'green' ? 'text-green-600' : 'text-slate-900'}`}
      >
        {value}
      </p>
    </div>
  )
}
