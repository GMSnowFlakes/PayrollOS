import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@payrollos/db'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { updateCompanySettings } from '@/lib/actions/settings'

const TIMEZONES = [
  'Asia/Manila', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
  'Australia/Sydney', 'Australia/Melbourne', 'America/Toronto', 'Europe/London', 'Asia/Singapore',
]

const COUNTRY_CODES = ['PH', 'US', 'AU', 'CA', 'GB', 'SG']
const CURRENCIES = ['PHP', 'USD', 'AUD', 'CAD', 'GBP', 'SGD']

const SETTING_TABS = [
  { href: '/settings', label: 'Company' },
  { href: '/settings/pay-schedules', label: 'Pay Schedules' },
  { href: '/settings/users', label: 'Users' },
  { href: '/settings/approval-workflows', label: 'Approval Workflows' },
]

export default async function SettingsPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const company = await prisma.company.findUnique({
    where: { id: session.user.companyId },
    select: { name: true, countryCode: true, timezone: true, currency: true, compliancePackVersion: true },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Settings</h1>
      </div>

      <div className="border-b border-gray-200">
        <nav className="-mb-px flex gap-6">
          {SETTING_TABS.map(tab => (
            <Link key={tab.href} href={tab.href}
              className={`border-b-2 pb-3 text-sm font-medium ${tab.href === '/settings' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
              {tab.label}
            </Link>
          ))}
        </nav>
      </div>

      <form action={updateCompanySettings} className="bg-white rounded-lg border border-gray-200 p-6 space-y-5 max-w-lg">
        <h2 className="text-sm font-medium text-gray-700">Company Profile</h2>

        <div>
          <label className="block text-sm font-medium text-gray-700">Company Name *</label>
          <input name="name" required defaultValue={company?.name ?? ''}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Country *</label>
            <select name="countryCode" required defaultValue={company?.countryCode ?? 'PH'}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              {COUNTRY_CODES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Currency *</label>
            <select name="currency" required defaultValue={company?.currency ?? 'PHP'}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Timezone *</label>
          <select name="timezone" required defaultValue={company?.timezone ?? 'Asia/Manila'}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            {TIMEZONES.map(tz => <option key={tz} value={tz}>{tz}</option>)}
          </select>
        </div>

        <div className="pt-2 border-t border-gray-100">
          <p className="text-xs text-gray-500">Compliance Pack Version: <span className="font-medium">{company?.compliancePackVersion ?? 'latest'}</span></p>
        </div>

        <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">
          Save Changes
        </button>
      </form>
    </div>
  )
}
