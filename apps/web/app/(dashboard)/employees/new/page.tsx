import { EmployeeForm } from '@/components/employees/employee-form'

export default function NewEmployeePage() {
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Add Employee</h1>
        <p className="mt-1 text-sm text-gray-500">Create a new employee profile</p>
      </div>
      <EmployeeForm />
    </div>
  )
}
