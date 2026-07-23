'use client'

import { useState, useTransition } from 'react'
import { approvePayrollRun } from '@/lib/actions/payroll'

export function ApproveButton({ runId }: { runId: string }) {
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const formAction = (formData: FormData) => {
    setError(null)
    startTransition(async () => {
      try {
        await approvePayrollRun(formData)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Approval failed')
      }
    })
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="runId" value={runId} />
      {error && (
        <div className="rounded-md bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}
      <button
        type="submit"
        disabled={isPending}
        className="w-full py-3 text-sm font-semibold text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
      >
        {isPending ? 'Approving...' : '✓ Approve & Release Payroll'}
      </button>
    </form>
  )
}
