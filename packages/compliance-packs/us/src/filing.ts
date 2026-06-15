import type { FilingDeadline } from '@payrollos/compliance-interface'

export function getUSFilingDeadlines(year: number): FilingDeadline[] {
  return [
    {
      filingType: 'FORM_941_Q1',
      label: `Form 941 Q1 ${year}`,
      dueDate: new Date(year, 3, 30),
      period: `${year}-Q1`,
      description: "Employer's Quarterly Federal Tax Return — Q1",
    },
    {
      filingType: 'FORM_941_Q2',
      label: `Form 941 Q2 ${year}`,
      dueDate: new Date(year, 6, 31),
      period: `${year}-Q2`,
      description: "Employer's Quarterly Federal Tax Return — Q2",
    },
    {
      filingType: 'FORM_941_Q3',
      label: `Form 941 Q3 ${year}`,
      dueDate: new Date(year, 9, 31),
      period: `${year}-Q3`,
      description: "Employer's Quarterly Federal Tax Return — Q3",
    },
    {
      filingType: 'FORM_941_Q4',
      label: `Form 941 Q4 ${year}`,
      dueDate: new Date(year + 1, 0, 31),
      period: `${year}-Q4`,
      description: "Employer's Quarterly Federal Tax Return — Q4",
    },
    {
      filingType: 'W2',
      label: `W-2 Distribution ${year}`,
      dueDate: new Date(year + 1, 0, 31),
      period: `${year}`,
      description: 'W-2 forms due to employees',
    },
    {
      filingType: 'W3',
      label: `W-3 SSA Filing ${year}`,
      dueDate: new Date(year + 1, 0, 31),
      period: `${year}`,
      description: 'Transmittal of Wage and Tax Statements to SSA',
    },
  ]
}
