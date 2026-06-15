import { RunPayrollForm } from '@/components/payroll/run-payroll-form'

export default function RunPayrollPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Run Payroll</h1>
        <p className="mt-1 text-sm text-gray-500">Select the pay period and start payroll calculations</p>
      </div>
      <RunPayrollForm />
    </div>
  )
}
