const TYPE_CONFIG: Record<string, { label: string; color: string }> = {
  CONTRACT: { label: 'Contract', color: 'bg-blue-100 text-blue-700' },
  PAYSLIP: { label: 'Payslip', color: 'bg-green-100 text-green-700' },
  ID: { label: 'ID Document', color: 'bg-purple-100 text-purple-700' },
  POLICY: { label: 'Policy', color: 'bg-gray-100 text-gray-700' },
  TAX: { label: 'Tax Form', color: 'bg-yellow-100 text-yellow-700' },
  COMPLIANCE: { label: 'Compliance', color: 'bg-orange-100 text-orange-700' },
  OTHER: { label: 'Other', color: 'bg-gray-100 text-gray-500' },
}

export function DocumentTypeBadge({ type }: { type: string }) {
  const config = TYPE_CONFIG[type] ?? TYPE_CONFIG.OTHER
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${config.color}`}>
      {config.label}
    </span>
  )
}
