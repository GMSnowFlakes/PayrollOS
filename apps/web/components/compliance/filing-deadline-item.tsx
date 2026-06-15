type FilingDeadlineItemProps = {
  filingType: string
  dueDate: Date
  description: string
}

export function FilingDeadlineItem({ filingType, dueDate, description }: FilingDeadlineItemProps) {
  const now = new Date()
  const daysUntil = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  const isUrgent = daysUntil <= 7
  const isOverdue = daysUntil < 0

  return (
    <div className={`flex items-center justify-between p-4 rounded-lg border ${
      isOverdue ? 'border-red-200 bg-red-50' :
      isUrgent  ? 'border-yellow-200 bg-yellow-50' :
      'border-gray-200 bg-white'
    }`}>
      <div>
        <p className="text-sm font-medium text-gray-900">{filingType}</p>
        <p className="text-xs text-gray-500 mt-0.5">{description}</p>
      </div>
      <div className="text-right">
        <p className={`text-sm font-semibold ${isOverdue ? 'text-red-600' : isUrgent ? 'text-yellow-600' : 'text-gray-700'}`}>
          {dueDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
        </p>
        <p className={`text-xs mt-0.5 ${isOverdue ? 'text-red-500' : isUrgent ? 'text-yellow-500' : 'text-gray-400'}`}>
          {isOverdue ? `${Math.abs(daysUntil)}d overdue` : daysUntil === 0 ? 'Due today' : `in ${daysUntil}d`}
        </p>
      </div>
    </div>
  )
}
