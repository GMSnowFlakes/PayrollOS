import type {
  CompliancePack, ContributionInput, ContributionResult, TaxInput, TaxResult,
  EmployeeComplianceData, CompanyComplianceData, ValidationError, FilingDeadline,
  PayrollPeriodInput, PayrollEntryInput, FilingReport, ContributionLabel, TaxLabel,
} from '@payrollos/compliance-interface'
import { computeCPP } from './cpp'
import { computeEI } from './ei'
import { computeCanadianTax } from './tax'

export class CanadaPack implements CompliancePack {
  readonly countryCode = 'CA'
  readonly version = '2025.1.0'
  readonly effectiveDate = new Date('2025-01-01')

  computeContributions(input: ContributionInput): ContributionResult {
    const cpp = computeCPP(input.grossPay, input.payFrequency, input.ytdGross)
    const ei = computeEI(input.grossPay, input.ytdGross)
    const lines = [
      { type: 'CPP', label: 'Canada Pension Plan', employeeShare: cpp.employeeShare, employerShare: cpp.employerShare, basis: cpp.basis },
      { type: 'EI', label: 'Employment Insurance', employeeShare: ei.employeeShare, employerShare: ei.employerShare, basis: ei.basis },
    ]
    return {
      lines,
      totalEmployeeDeduction: lines.reduce((s, l) => s + l.employeeShare, 0),
      totalEmployerContribution: lines.reduce((s, l) => s + l.employerShare, 0),
    }
  }

  computeTax(input: TaxInput): TaxResult {
    const { totalTax, federalTax, provincialTax } = computeCanadianTax(input.grossPay, input.payFrequency)
    return {
      taxableIncome: input.grossPay - input.totalDeductions,
      taxWithheld: totalTax,
      taxTableRef: 'CRA_T4032_2025',
      breakdownJson: { federalTax, provincialTax } as Record<string, number>,
    }
  }

  computeNetPay(gross: number, contributions: ContributionResult, tax: TaxResult, otherDeductions = 0, otherAdditions = 0): number {
    return Math.round((gross - contributions.totalEmployeeDeduction - tax.taxWithheld - otherDeductions + otherAdditions) * 100) / 100
  }

  validateEmployee(employee: EmployeeComplianceData): ValidationError[] {
    const errors: ValidationError[] = []
    if (!employee.governmentIds['SIN']) {
      errors.push({ field: 'SIN', message: 'Social Insurance Number (SIN) is required', severity: 'error' })
    }
    return errors
  }

  validateCompany(company: CompanyComplianceData): ValidationError[] {
    const errors: ValidationError[] = []
    if (!company.registrationNumbers['BN']) {
      errors.push({ field: 'BN', message: 'CRA Business Number (BN) is required', severity: 'error' })
    }
    return errors
  }

  getFilingDeadlines(year: number): FilingDeadline[] {
    return [
      { filingType: 'T4', label: `T4 Slips ${year}`, dueDate: new Date(year + 1, 1, 28), period: `${year}`, description: 'Statement of Remuneration Paid to employees' },
      { filingType: 'T4_SUMMARY', label: `T4 Summary ${year}`, dueDate: new Date(year + 1, 1, 28), period: `${year}`, description: 'Summary of Remuneration Paid' },
    ]
  }

  generateFilingReport(period: PayrollPeriodInput, entries: PayrollEntryInput[]): FilingReport {
    return {
      filingType: 'T4',
      period: `${period.startDate.getFullYear()}`,
      generatedAt: new Date(),
      dataJson: { employeeCount: entries.length, totalIncome: entries.reduce((s, e) => s + e.grossPay, 0) },
      fileFormat: 'xml',
    }
  }

  getContributionLabels(): ContributionLabel[] {
    return [
      { type: 'CPP', label: 'CPP', description: 'Canada Pension Plan — 5.95% up to $68,500 YMPE', paidBy: 'both' },
      { type: 'EI', label: 'EI', description: 'Employment Insurance — 1.66% employee, 2.324% employer', paidBy: 'both' },
    ]
  }

  getTaxLabels(): TaxLabel[] {
    return [{ type: 'INCOME_TAX', label: 'Income Tax', description: 'Federal + Provincial income tax (CRA T4032)' }]
  }
}

export default CanadaPack
