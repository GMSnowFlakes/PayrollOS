import Link from 'next/link'

type MissingDataAlertProps = {
  employeeName: string
  employeeId: string
  missingFields: string[]
}

export function MissingDataAlert({ employeeName, employeeId, missingFields }: MissingDataAlertProps) {
  return (
    <div className="flex items-center justify-between p-4 bg-orange-50 border border-orange-200 rounded-lg">
      <div>
        <p className="text-sm font-medium text-gray-900">{employeeName}</p>
        <p className="text-xs text-orange-600 mt-0.5">Missing: {missingFields.join(', ')}</p>
      </div>
      <Link href={`/employees/${employeeId}`} className="text-xs text-blue-600 hover:text-blue-800 font-medium">
        Fix →
      </Link>
    </div>
  )
}
