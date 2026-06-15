import type { FilingDeadline } from '@payrollos/compliance-interface'

export function getAustraliaFilingDeadlines(year: number): FilingDeadline[] {
  return [
    {
      filingType: 'STP_FINALISATION',
      label: `STP Finalisation FY${year - 1}-${year}`,
      dueDate: new Date(year, 6, 14),
      period: `FY${year - 1}-${year}`,
      description: 'Single Touch Payroll end-of-year finalisation declaration',
    },
    {
      filingType: 'PAYG_SUMMARY',
      label: `PAYG Payment Summary FY${year - 1}-${year}`,
      dueDate: new Date(year, 6, 14),
      period: `FY${year - 1}-${year}`,
      description: 'Annual PAYG payment summary annual report',
    },
    {
      filingType: 'SUPER_Q1',
      label: `Superannuation Q1 FY${year}`,
      dueDate: new Date(year, 9, 28),
      period: `${year}-Q1`,
      description: 'Super guarantee contributions Q1 (Jul-Sep)',
    },
    {
      filingType: 'SUPER_Q2',
      label: `Superannuation Q2 FY${year}`,
      dueDate: new Date(year + 1, 0, 28),
      period: `${year}-Q2`,
      description: 'Super guarantee contributions Q2 (Oct-Dec)',
    },
    {
      filingType: 'SUPER_Q3',
      label: `Superannuation Q3 FY${year}`,
      dueDate: new Date(year + 1, 3, 28),
      period: `${year}-Q3`,
      description: 'Super guarantee contributions Q3 (Jan-Mar)',
    },
    {
      filingType: 'SUPER_Q4',
      label: `Superannuation Q4 FY${year}`,
      dueDate: new Date(year + 1, 6, 28),
      period: `${year}-Q4`,
      description: 'Super guarantee contributions Q4 (Apr-Jun)',
    },
  ]
}
