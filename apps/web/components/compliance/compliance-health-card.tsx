type HealthStatus = 'ok' | 'warning' | 'error'

type ComplianceHealthCardProps = {
  title: string
  value: string | number
  status: HealthStatus
  description: string
}

const STATUS_STYLES: Record<HealthStatus, { border: string; icon: string }> = {
  ok:      { border: 'border-green-200',  icon: '✅' },
  warning: { border: 'border-yellow-300', icon: '⚠️' },
  error:   { border: 'border-red-300',    icon: '❌' },
}

export function ComplianceHealthCard({ title, value, status, description }: ComplianceHealthCardProps) {
  const styles = STATUS_STYLES[status]
  return (
    <div className={`bg-white rounded-lg border-2 ${styles.border} p-5`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="mt-1 text-2xl font-bold text-gray-900">{value}</p>
          <p className="mt-1 text-xs text-gray-500">{description}</p>
        </div>
        <span className="text-xl">{styles.icon}</span>
      </div>
    </div>
  )
}
