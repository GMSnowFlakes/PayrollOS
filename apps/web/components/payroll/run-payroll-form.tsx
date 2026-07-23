'use client'

import { useState, useTransition } from 'react'
import { initiatePayrollRun } from '@/lib/actions/payroll'

export function RunPayrollForm() {
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const formAction = (formData: FormData) => {
    setError(null)
    startTransition(async () => {
      try {
        await initiatePayrollRun(formData)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to start payroll run')
      }
    })
  }

  // Default date range: current month
  const now = new Date()
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0]

  return (
    <form action={formAction} className="bg-white rounded-lg border border-gray-200 p-6 space-y-6 max-w-lg">
      {error && (
        <div className="rounded-md bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700">Pay Period Start *</label>
        <input name="startDate" type="date" required defaultValue={firstDay}
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Pay Period End *</label>
        <input name="endDate" type="date" required defaultValue={lastDay}
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Pay Frequency *</label>
        <select name="frequency" required
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="MONTHLY">Monthly</option>
          <option value="SEMI_MONTHLY">Semi-Monthly</option>
          <option value="BI_WEEKLY">Bi-Weekly</option>
          <option value="WEEKLY">Weekly</option>
        </select>
      </div>

      <div className="bg-yellow-50 rounded-md p-4 text-sm text-yellow-700">
        ⚠️ Starting a payroll run will lock the pay period and begin calculations for all active employees.
      </div>

      <div className="flex gap-3">
        <a href="/payroll" className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
          Cancel
        </a>
        <button type="submit" disabled={isPending}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50">
          {isPending ? 'Starting...' : 'Start Payroll Run'}
        </button>
      </div>
    </form>
  )
}
