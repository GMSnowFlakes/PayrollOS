import type {
  CompliancePack, ContributionInput, ContributionResult, TaxInput, TaxResult,
  EmployeeComplianceData, CompanyComplianceData, ValidationError, FilingDeadline,
  PayrollPeriodInput, PayrollEntryInput, FilingReport, ContributionLabel, TaxLabel,
} from '@payrollos/compliance-interface'
import { computeCPF } from './cpf'

export class SingaporePack implements CompliancePack {
  readonly countryCode = 'SG'
  readonly version = '2025.1.0'
  readonly effectiveDate = new Date('2025-01-01')

  computeContributions(input: ContributionInput): ContributionResult {
    const age = input.age ?? 35
    const cpf = computeCPF(input.grossPay, age)
    const lines = [{ type: 'CPF', label: 'CPF Contribution', employeeShare: cpf.employeeShare, employerShare: cpf.employerShare, basis: cpf.basis }]
    return {
      lines,
      totalEmployeeDeduction: cpf.employeeShare,
      totalEmployerContribution: cpf.employerShare,
    }
  }

  computeTax(_input: TaxInput): TaxResult {
    // Singapore employees self-assess via IRAS — no employer withholding for residents
    return {
      taxableIncome: _input.grossPay,
      taxWithheld: 0,
      taxTableRef: 'IRAS_NO_WITHHOLDING',
      breakdownJson: { selfAssess: 1 } as Record<string, number>,
    }
  }

  computeNetPay(gross: number, contributions: ContributionResult, tax: TaxResult, otherDeductions = 0, otherAdditions = 0): number {
    return Math.round((gross - contributions.totalEmployeeDeduction - tax.taxWithheld - otherDeductions + otherAdditions) * 100) / 100
  }

  validateEmployee(employee: EmployeeComplianceData): ValidationError[] {
    const errors: ValidationError[] = []
    if (!employee.governmentIds['NRIC'] && !employee.governmentIds['FIN']) {
      errors.push({ field: 'NRIC_OR_FIN', message: 'NRIC (citizens/PRs) or FIN (foreigners) is required', severity: 'error' })
    }
    return errors
  }

  validateCompany(company: CompanyComplianceData): ValidationError[] {
    const errors: ValidationError[] = []
    if (!company.registrationNumbers['UEN']) {
      errors.push({ field: 'UEN', message: 'ACRA Unique Entity Number (UEN) is required', severity: 'error' })
    }
    return errors
  }

  getFilingDeadlines(year: number): FilingDeadline[] {
    return [
      { filingType: 'IR8A', label: `IR8A ${year}`, dueDate: new Date(year + 1, 2, 1), period: `${year}`, description: "Annual Return of Employee's Remuneration to IRAS" },
      { filingType: 'CPF_MONTHLY', label: `CPF Monthly ${year}`, dueDate: new Date(year, 0, 14), period: `${year}-01`, description: 'Monthly CPF contributions due 14th of following month' },
    ]
  }

  generateFilingReport(period: PayrollPeriodInput, entries: PayrollEntryInput[]): FilingReport {
    const totalCPF = entries.reduce((s, e) => {
      const c = e.contributions.lines.find(l => l.type === 'CPF')
      return s + (c?.employeeShare ?? 0) + (c?.employerShare ?? 0)
    }, 0)
    return {
      filingType: 'IR8A',
      period: `${period.startDate.getFullYear()}`,
      generatedAt: new Date(),
      dataJson: {
        employeeCount: entries.length,
        totalGross: entries.reduce((s, e) => s + e.grossPay, 0),
        totalCPF,
      },
      fileFormat: 'json',
    }
  }

  getContributionLabels(): ContributionLabel[] {
    return [{ type: 'CPF', label: 'CPF', description: 'Employee 20% + Employer 17% (age-graduated, OW ceiling $6,800)', paidBy: 'both' }]
  }

  getTaxLabels(): TaxLabel[] {
    return [{ type: 'IRAS', label: 'Income Tax', description: 'No employer withholding — employees self-assess via IRAS' }]
  }
}

export default SingaporePack
