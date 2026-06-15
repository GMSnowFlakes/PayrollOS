import type {
  CompliancePack,
  ContributionInput,
  ContributionResult,
  TaxInput,
  TaxResult,
  EmployeeComplianceData,
  CompanyComplianceData,
  ValidationError,
  FilingDeadline,
  PayrollPeriodInput,
  PayrollEntryInput,
  FilingReport,
  ContributionLabel,
  TaxLabel,
} from '@payrollos/compliance-interface'
import { computeSSS } from './sss'
import { computePhilHealth } from './philhealth'
import { computePagIbig } from './pagibig'
import { computeTRAINTax } from './train-tax'
import { getPhilippinesFilingDeadlines } from './filing'

export class PhilippinesPack implements CompliancePack {
  readonly countryCode = 'PH'
  readonly version = '2025.1.0'
  readonly effectiveDate = new Date('2025-01-01')

  computeContributions(input: ContributionInput): ContributionResult {
    const sss = computeSSS(input.grossPay)
    const ph = computePhilHealth(input.grossPay)
    const pib = computePagIbig(input.grossPay)

    const lines = [
      {
        type: 'SSS',
        label: 'SSS Contribution',
        employeeShare: sss.employeeShare,
        employerShare: sss.employerShare,
        basis: sss.msc,
      },
      {
        type: 'PHILHEALTH',
        label: 'PhilHealth Contribution',
        employeeShare: ph.employeeShare,
        employerShare: ph.employerShare,
        basis: ph.basis,
      },
      {
        type: 'PAGIBIG',
        label: 'Pag-IBIG Contribution',
        employeeShare: pib.employeeShare,
        employerShare: pib.employerShare,
        basis: pib.basis,
      },
    ]

    return {
      lines,
      totalEmployeeDeduction: lines.reduce((s, l) => s + l.employeeShare, 0),
      totalEmployerContribution: lines.reduce((s, l) => s + l.employerShare, 0),
    }
  }

  computeTax(input: TaxInput): TaxResult {
    const { taxWithheld, annualTaxableIncome, taxableIncome } = computeTRAINTax(
      input.grossPay,
      input.payFrequency,
      input.totalDeductions
    )

    return {
      taxableIncome,
      taxWithheld,
      taxTableRef: 'TRAIN_2025',
      breakdownJson: { annualTaxableIncome, monthlyTax: taxWithheld } as Record<string, number>,
    }
  }

  computeNetPay(
    gross: number,
    contributions: ContributionResult,
    tax: TaxResult,
    otherDeductions = 0,
    otherAdditions = 0
  ): number {
    const netPay =
      gross -
      contributions.totalEmployeeDeduction -
      tax.taxWithheld -
      otherDeductions +
      otherAdditions
    return Math.round(netPay * 100) / 100
  }

  validateEmployee(employee: EmployeeComplianceData): ValidationError[] {
    const errors: ValidationError[] = []
    if (!employee.governmentIds['SSS']) {
      errors.push({ field: 'SSS', message: 'SSS number is required', severity: 'error' })
    }
    if (!employee.governmentIds['PHILHEALTH']) {
      errors.push({ field: 'PHILHEALTH', message: 'PhilHealth number is required', severity: 'error' })
    }
    if (!employee.governmentIds['PAGIBIG']) {
      errors.push({ field: 'PAGIBIG', message: 'Pag-IBIG number is required', severity: 'warning' })
    }
    if (!employee.governmentIds['TIN']) {
      errors.push({ field: 'TIN', message: 'TIN is required for tax withholding', severity: 'error' })
    }
    return errors
  }

  validateCompany(company: CompanyComplianceData): ValidationError[] {
    const errors: ValidationError[] = []
    if (!company.registrationNumbers['BIR']) {
      errors.push({ field: 'BIR', message: 'BIR TIN is required', severity: 'error' })
    }
    if (!company.registrationNumbers['SSS_EMPLOYER']) {
      errors.push({ field: 'SSS_EMPLOYER', message: 'SSS Employer ID is required', severity: 'error' })
    }
    return errors
  }

  getFilingDeadlines(year: number): FilingDeadline[] {
    return getPhilippinesFilingDeadlines(year)
  }

  generateFilingReport(
    period: PayrollPeriodInput,
    entries: PayrollEntryInput[]
  ): FilingReport {
    const totalTaxWithheld = entries.reduce(
      (sum, e) => sum + e.taxComputation.taxWithheld,
      0
    )
    return {
      filingType: 'BIR_1601C',
      period: `${period.startDate.getFullYear()}-${String(period.startDate.getMonth() + 1).padStart(2, '0')}`,
      generatedAt: new Date(),
      dataJson: {
        totalTaxWithheld: Math.round(totalTaxWithheld * 100) / 100,
        employeeCount: entries.length,
        period: period.id,
      },
      fileFormat: 'json',
    }
  }

  getContributionLabels(): ContributionLabel[] {
    return [
      { type: 'SSS', label: 'SSS', description: 'Social Security System', paidBy: 'both' },
      { type: 'PHILHEALTH', label: 'PhilHealth', description: 'Philippine Health Insurance Corporation', paidBy: 'both' },
      { type: 'PAGIBIG', label: 'Pag-IBIG', description: 'Home Development Mutual Fund', paidBy: 'both' },
    ]
  }

  getTaxLabels(): TaxLabel[] {
    return [
      { type: 'WITHHOLDING_TAX', label: 'Withholding Tax', description: 'BIR TRAIN Law income tax withheld' },
    ]
  }
}

export default PhilippinesPack
