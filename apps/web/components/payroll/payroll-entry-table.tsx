type PayrollEntry = {
  id: string
  grossPay: string | number
  netPay: string | number
  currency: string
  employee: {
    employeeNumber: string
    profile: { firstName: string; lastName: string } | null
  }
}

export function PayrollEntryTable({ entries }: { entries: PayrollEntry[] }) {
  const total = entries.reduce((sum, e) => sum + Number(e.netPay), 0)
  const currency = entries[0]?.currency ?? 'USD'

  return (
    <div className="space-y-3">
      <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Employee</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Gross Pay</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Deductions</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Net Pay</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {entries.map(entry => {
              const gross = Number(entry.grossPay)
              const net = Number(entry.netPay)
              const deductions = gross - net
              const name = entry.employee.profile
                ? `${entry.employee.profile.firstName} ${entry.employee.profile.lastName}`
                : entry.employee.employeeNumber

              return (
                <tr key={entry.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <p className="text-sm font-medium text-gray-900">{name}</p>
                    <p className="text-xs text-gray-500">#{entry.employee.employeeNumber}</p>
                  </td>
                  <td className="px-6 py-4 text-right text-sm text-gray-900">{gross.toLocaleString()}</td>
                  <td className="px-6 py-4 text-right text-sm text-red-600">-{deductions.toLocaleString()}</td>
                  <td className="px-6 py-4 text-right text-sm font-semibold text-gray-900">{net.toLocaleString()}</td>
                </tr>
              )
            })}
          </tbody>
          <tfoot className="bg-gray-50">
            <tr>
              <td className="px-6 py-3 text-sm font-medium text-gray-900">Total ({entries.length} employees)</td>
              <td colSpan={2}></td>
              <td className="px-6 py-3 text-right text-sm font-bold text-gray-900">{currency} {total.toLocaleString()}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}
