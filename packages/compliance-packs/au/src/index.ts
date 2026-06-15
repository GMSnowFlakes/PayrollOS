import type {
  CompliancePack, ContributionInput, ContributionResult, TaxInput, TaxResult,
  EmployeeComplianceData, CompanyComplianceData, ValidationError, FilingDeadline,
  PayrollPeriodInput, PayrollEntryInput, FilingReport, ContributionLabel, TaxLabel,
} from '@payrollos/compliance-interface'
import { computeSuper } from './super'
import { computePAYG } from './payg'
import { getAustraliaFilingDeadlines } from './filing'

export class AustraliaPack implements CompliancePack {
  readonly countryCode = 'AU'
  readonly version = '2025.1.0'
  readonly effectiveDate = new Date('2024-07-01')

  computeContributions(input: ContributionInput): ContributionResult {
    const super_ = computeSuper(input.grossPay)
    const lines = [{
      type: 'SUPERANNUATION',
      label: 'Superannuation Guarantee',
      employeeShare: 0,
      employerShare: super_.employerShare,
      basis: super_.basis,
    }]
    return {
      lines,
      totalEmployeeDeduction: 0,
      totalEmployerContribution: super_.employerShare,
    }
  }

  computeTax(input: TaxInput): TaxResult {
    const { taxWithheld, annualTaxableIncome } = computePAYG(input.grossPay, input.payFrequency)
    return {
      taxableIncome: input.grossPay,
      taxWithheld,
      taxTableRef: 'ATO_PAYG_2025',
      breakdownJson: { annualTaxableIncome, medicareLevy: 1 } as Record<string, number>,
    }
  }

  computeNetPay(gross: number, contributions: ContributionResult, tax: TaxResult, otherDeductions = 0, otherAdditions = 0): number {
    return Math.round((gross - tax.taxWithheld - otherDeductions + otherAdditions) * 100) / 100
  }

  validateEmployee(employee: EmployeeComplianceData): ValidationError[] {
    const errors: ValidationError[] = []
    if (!employee.governmentIds['TFN']) {
      errors.push({ field: 'TFN', message: 'Tax File Number (TFN) is required', severity: 'warning' })
    }
    return errors
  }

  validateCompany(company: CompanyComplianceData): ValidationError[] {
    const errors: ValidationError[] = []
    if (!company.registrationNumbers['ABN']) {
      errors.push({ field: 'ABN', message: 'Australian Business Number (ABN) is required', severity: 'error' })
    }
    return errors
  }

  getFilingDeadlines(year: number): FilingDeadline[] {
    return getAustraliaFilingDeadlines(year)
  }

  generateFilingReport(period: PayrollPeriodInput, entries: PayrollEntryInput[]): FilingReport {
    return {
      filingType: 'STP_EVENT',
      period: period.id,
      generatedAt: new Date(),
      dataJson: {
        employeeCount: entries.length,
        totalGross: entries.reduce((s, e) => s + e.grossPay, 0),
        totalTax: entries.reduce((s, e) => s + e.taxComputation.taxWithheld, 0),
        totalSuper: entries.reduce((s, e) => {
          const s_ = e.contributions.lines.find(l => l.type === 'SUPERANNUATION')
          return s + (s_?.employerShare ?? 0)
        }, 0),
      },
      fileFormat: 'xml',
    }
  }

  getContributionLabels(): ContributionLabel[] {
    return [{ type: 'SUPERANNUATION', label: 'Superannuation', description: '11.5% Super Guarantee (employer only)', paidBy: 'employer' }]
  }

  getTaxLabels(): TaxLabel[] {
    return [{ type: 'PAYG', label: 'PAYG Withholding', description: 'ATO NAT 1008 withholding tables + Medicare Levy' }]
  }
}

export default AustraliaPack
