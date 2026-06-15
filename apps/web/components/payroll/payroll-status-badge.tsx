type PayrollStatus = 'PENDING' | 'PROCESSING' | 'PREVIEW' | 'AWAITING_APPROVAL' | 'APPROVED' | 'FINALIZED' | 'FAILED' | 'CANCELLED'

const STATUS_CONFIG: Record<PayrollStatus, { label: string; className: string }> = {
  PENDING:           { label: 'Pending',           className: 'bg-gray-100 text-gray-600' },
  PROCESSING:        { label: 'Processing',        className: 'bg-blue-100 text-blue-700 animate-pulse' },
  PREVIEW:           { label: 'Preview Ready',     className: 'bg-yellow-100 text-yellow-700' },
  AWAITING_APPROVAL: { label: 'Awaiting Approval', className: 'bg-orange-100 text-orange-700' },
  APPROVED:          { label: 'Approved',          className: 'bg-green-100 text-green-700' },
  FINALIZED:         { label: 'Finalized',         className: 'bg-emerald-100 text-emerald-800' },
  FAILED:            { label: 'Failed',            className: 'bg-red-100 text-red-700' },
  CANCELLED:         { label: 'Cancelled',         className: 'bg-gray-100 text-gray-400 line-through' },
}

export function PayrollStatusBadge({ status }: { status: PayrollStatus }) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.PENDING
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.className}`}>
      {config.label}
    </span>
  )
}
