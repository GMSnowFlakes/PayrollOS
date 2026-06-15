import type {
  CompliancePack, ContributionInput, ContributionResult,
  TaxInput, TaxResult, EmployeeComplianceData, CompanyComplianceData,
  ValidationError, FilingDeadline, PayrollPeriodInput, PayrollEntryInput,
  FilingReport, ContributionLabel, TaxLabel,
} from '@payrollos/compliance-interface'
import { computeFICA } from './fica'
import { computeFederalTax } from './federal-tax'
import { computeStateTax } from './state-tax'
import { getUSFilingDeadlines } from './filing'

export class UnitedStatesPack implements CompliancePack {
  readonly countryCode = 'US'
  readonly version = '2025.1.0'
  readonly effectiveDate = new Date('2025-01-01')

  computeContributions(input: ContributionInput): ContributionResult {
    const fica = computeFICA(input.grossPay, input.ytdGross)
    const lines = [
      {
        type: 'SOCIAL_SECURITY',
        label: 'Social Security',
        employeeShare: fica.socialSecurityEmployee,
        employerShare: fica.socialSecurityEmployer,
        basis: input.grossPay,
      },
      {
        type: 'MEDICARE',
        label: 'Medicare',
        employeeShare: fica.medicareEmployee,
        employerShare: fica.medicareEmployer,
        basis: input.grossPay,
      },
    ]
    return {
      lines,
      totalEmployeeDeduction: lines.reduce((s, l) => s + l.employeeShare, 0),
      totalEmployerContribution: lines.reduce((s, l) => s + l.employerShare, 0),
    }
  }

  computeTax(input: TaxInput): TaxResult {
    const { taxWithheld, annualTaxableIncome } = computeFederalTax(
      input.grossPay,
      input.payFrequency,
      input.totalDeductions,
      input.filingStatus ?? 'SINGLE'
    )
    const stateTax = computeStateTax(input.grossPay, input.payFrequency, input.stateCode ?? 'CA')
    const totalTax = Math.round((taxWithheld + stateTax) * 100) / 100

    return {
      taxableIncome: input.grossPay - input.totalDeductions,
      taxWithheld: totalTax,
      taxTableRef: 'IRS_2025_PUBLICATION_15T',
      breakdownJson: {
        federalWithholding: taxWithheld,
        stateTax,
        annualTaxableIncome,
      } as Record<string, number>,
    }
  }

  computeNetPay(gross: number, contributions: ContributionResult, tax: TaxResult, otherDeductions = 0, otherAdditions = 0): number {
    return Math.round((gross - contributions.totalEmployeeDeduction - tax.taxWithheld - otherDeductions + otherAdditions) * 100) / 100
  }

  validateEmployee(employee: EmployeeComplianceData): ValidationError[] {
    const errors: ValidationError[] = []
    if (!employee.governmentIds['SSN']) {
      errors.push({ field: 'SSN', message: 'Social Security Number is required', severity: 'error' })
    }
    return errors
  }

  validateCompany(company: CompanyComplianceData): ValidationError[] {
    const errors: ValidationError[] = []
    if (!company.registrationNumbers['EIN']) {
      errors.push({ field: 'EIN', message: 'Employer Identification Number (EIN) is required', severity: 'error' })
    }
    return errors
  }

  getFilingDeadlines(year: number): FilingDeadline[] {
    return getUSFilingDeadlines(year)
  }

  generateFilingReport(period: PayrollPeriodInput, entries: PayrollEntryInput[]): FilingReport {
    const totalFederalTax = entries.reduce((s, e) => s + e.taxComputation.taxWithheld, 0)
    const totalSS = entries.reduce((s, e) => {
      const ss = e.contributions.lines.find(l => l.type === 'SOCIAL_SECURITY')
      return s + (ss ? ss.employeeShare + ss.employerShare : 0)
    }, 0)
    return {
      filingType: 'FORM_941',
      period: `${period.startDate.getFullYear()}-Q${Math.ceil((period.startDate.getMonth() + 1) / 3)}`,
      generatedAt: new Date(),
      dataJson: {
        totalFederalTax: Math.round(totalFederalTax * 100) / 100,
        totalSocialSecurity: Math.round(totalSS * 100) / 100,
        employeeCount: entries.length,
      },
      fileFormat: 'json',
    }
  }

  getContributionLabels(): ContributionLabel[] {
    return [
      { type: 'SOCIAL_SECURITY', label: 'Social Security', description: 'OASDI — 6.2% up to $168,600', paidBy: 'both' },
      { type: 'MEDICARE', label: 'Medicare', description: '1.45% on all wages + 0.9% above $200k', paidBy: 'both' },
    ]
  }

  getTaxLabels(): TaxLabel[] {
    return [
      { type: 'FEDERAL_INCOME_TAX', label: 'Federal Income Tax', description: 'IRS Publication 15-T withholding' },
      { type: 'STATE_INCOME_TAX', label: 'State Income Tax', description: 'State-specific withholding' },
    ]
  }
}

export default UnitedStatesPack
