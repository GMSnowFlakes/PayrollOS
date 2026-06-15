'use client'

import { useState } from 'react'
import { ChevronDown, Building2, Check } from 'lucide-react'
import { clsx } from 'clsx'

interface Company {
  id: string
  name: string
  country: string
}

interface CompanySwitcherProps {
  companies: Company[]
  currentCompanyId: string
}

export function CompanySwitcher({ companies, currentCompanyId }: CompanySwitcherProps) {
  const [open, setOpen] = useState(false)
  const current = companies.find(c => c.id === currentCompanyId) ?? companies[0]

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(prev => !prev)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors w-full"
      >
        <Building2 size={14} className="text-blue-400 flex-shrink-0" />
        <span className="text-sm text-white font-medium flex-1 text-left truncate">
          {current?.name ?? 'Select Company'}
        </span>
        <ChevronDown size={14} className={clsx('text-slate-400 transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="absolute bottom-full left-0 right-0 mb-1 bg-slate-800 border border-slate-700 rounded-lg overflow-hidden shadow-lg z-50">
          {companies.map(company => (
            <button
              key={company.id}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 w-full px-3 py-2.5 text-sm hover:bg-slate-700 transition-colors"
            >
              <Building2 size={14} className="text-slate-400 flex-shrink-0" />
              <div className="flex-1 text-left">
                <p className="text-white font-medium truncate">{company.name}</p>
                <p className="text-slate-400 text-xs">{company.country}</p>
              </div>
              {company.id === currentCompanyId && (
                <Check size={14} className="text-blue-400 flex-shrink-0" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
