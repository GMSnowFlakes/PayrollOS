import type { FilingDeadline } from '@payrollos/compliance-interface'

export function getPhilippinesFilingDeadlines(year: number): FilingDeadline[] {
  const deadlines: FilingDeadline[] = []

  // BIR Form 1601-C — Monthly Remittance of Creditable Income Taxes Withheld
  for (let month = 1; month <= 12; month++) {
    const dueMonth = month === 12 ? 1 : month + 1
    const dueYear = month === 12 ? year + 1 : year
    deadlines.push({
      filingType: 'BIR_1601C',
      label: `BIR 1601-C — ${new Date(year, month - 1).toLocaleString('default', { month: 'long' })} ${year}`,
      dueDate: new Date(dueYear, dueMonth - 1, 10),
      period: `${year}-${String(month).padStart(2, '0')}`,
      description: 'Monthly remittance of withheld taxes on compensation',
    })
  }

  deadlines.push({
    filingType: 'BIR_2316',
    label: `BIR 2316 — ${year} Annual`,
    dueDate: new Date(year + 1, 0, 31),
    period: `${year}`,
    description: 'Annual certificate of compensation and tax withheld per employee',
  })

  deadlines.push({
    filingType: 'BIR_ALPHALIST',
    label: `Alphalist of Employees — ${year}`,
    dueDate: new Date(year + 1, 0, 31),
    period: `${year}`,
    description: 'Annual alphabetical list of employees and taxes withheld',
  })

  for (let month = 1; month <= 12; month++) {
    const dueMonth = month === 12 ? 1 : month + 1
    const dueYear = month === 12 ? year + 1 : year
    deadlines.push({
      filingType: 'SSS_MONTHLY',
      label: `SSS R3 — ${new Date(year, month - 1).toLocaleString('default', { month: 'long' })} ${year}`,
      dueDate: new Date(dueYear, dueMonth, 0),
      period: `${year}-${String(month).padStart(2, '0')}`,
      description: 'Monthly SSS contribution remittance',
    })
  }

  return deadlines.sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime())
}
