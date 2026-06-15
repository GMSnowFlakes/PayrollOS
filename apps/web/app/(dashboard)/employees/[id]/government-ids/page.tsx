import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect, notFound } from 'next/navigation'
import { addGovernmentId } from '@/lib/actions/government-ids'

const ID_TYPES_BY_COUNTRY: Record<string, string[]> = {
  PH: ['SSS', 'PhilHealth', 'Pag-IBIG (HDMF)', 'TIN', 'UMID', 'Passport', "Driver's License"],
  US: ['SSN', 'EIN', 'Passport', "Driver's License", 'State ID'],
  AU: ['TFN', 'ABN', 'Medicare', 'Passport'],
  CA: ['SIN', 'Passport', "Driver's License"],
  GB: ['NI Number', 'Passport', "Driver's License"],
  SG: ['NRIC', 'FIN', 'Passport', 'CPF Account'],
}

export default async function GovernmentIdsPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const employee = await prisma.employee.findFirst({
    where: { id: params.id, companyId: session.user.companyId, deletedAt: null },
    include: {
      governmentIds: true,
      company: { select: { countryCode: true } },
    },
  })

  if (!employee) notFound()

  const idTypes = ID_TYPES_BY_COUNTRY[employee.company.countryCode] ?? ['National ID', 'Passport', 'Tax ID']

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-medium text-gray-900">Government IDs</h2>

      <form action={addGovernmentId} className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
        <h3 className="text-sm font-medium text-gray-700">Add Government ID</h3>
        <input type="hidden" name="employeeId" value={params.id} />
        <input type="hidden" name="countryCode" value={employee.company.countryCode} />
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600">ID Type *</label>
            <select name="idType" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm">
              {idTypes.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">ID Number *</label>
            <input name="idNumber" required className="mt-1 block w-full rounded border border-gray-300 px-2 py-1.5 text-sm" />
          </div>
        </div>
        <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">Add ID</button>
      </form>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Number</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Country</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {employee.governmentIds.map(id => (
              <tr key={id.id}>
                <td className="px-6 py-4 text-sm font-medium text-gray-900">{id.idType}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{id.idNumber}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{id.countryCode}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
