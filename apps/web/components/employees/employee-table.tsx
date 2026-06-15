'use client'

import Link from 'next/link'
import { EmployeeStatusBadge } from './employee-status-badge'

type Employee = {
  id: string
  employeeNumber: string
  status: 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE' | 'TERMINATED'
  hireDate: Date
  profile: { firstName: string; lastName: string } | null
}

export function EmployeeTable({ employees }: { employees: Employee[] }) {
  return (
    <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 rounded-lg">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Employee</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hire Date</th>
            <th className="relative px-6 py-3"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {employees.map((emp) => (
            <tr key={emp.id} className="hover:bg-gray-50">
              <td className="px-6 py-4 whitespace-nowrap">
                <div className="flex items-center">
                  <div className="h-10 w-10 rounded-full bg-slate-700 flex items-center justify-center text-white text-sm font-medium">
                    {emp.profile ? `${emp.profile.firstName[0]}${emp.profile.lastName[0]}` : '??'}
                  </div>
                  <div className="ml-4">
                    <div className="text-sm font-medium text-gray-900">
                      {emp.profile ? `${emp.profile.firstName} ${emp.profile.lastName}` : 'Unknown'}
                    </div>
                  </div>
                </div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{emp.employeeNumber}</td>
              <td className="px-6 py-4 whitespace-nowrap">
                <EmployeeStatusBadge status={emp.status} />
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {new Date(emp.hireDate).toLocaleDateString()}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                <Link href={`/employees/${emp.id}`} className="text-blue-600 hover:text-blue-900">View</Link>
              </td>
            </tr>
          ))}
          {employees.length === 0 && (
            <tr>
              <td colSpan={5} className="px-6 py-12 text-center text-sm text-gray-500">
                No employees found. <Link href="/employees/new" className="text-blue-600">Add your first employee</Link>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
