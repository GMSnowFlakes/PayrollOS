import type {
  CompliancePack, ContributionInput, ContributionResult, TaxInput, TaxResult,
  EmployeeComplianceData, CompanyComplianceData, ValidationError, FilingDeadline,
  PayrollPeriodInput, PayrollEntryInput, FilingReport, ContributionLabel, TaxLabel,
} from '@payrollos/compliance-interface'
import { computeNI } from './ni'
import { computePAYE } from './paye'

const PENSION_EMPLOYEE_RATE = 0.05
const PENSION_EMPLOYER_RATE = 0.03

export class UnitedKingdomPack implements CompliancePack {
  readonly countryCode = 'UK'
  readonly version = '2025.1.0'
  readonly effectiveDate = new Date('2024-04-06')

  computeContributions(input: ContributionInput): ContributionResult {
    const ni = computeNI(input.grossPay, input.payFrequency)
    const pensionEmployee = Math.round(input.grossPay * PENSION_EMPLOYEE_RATE * 100) / 100
    const pensionEmployer = Math.round(input.grossPay * PENSION_EMPLOYER_RATE * 100) / 100
    const lines = [
      { type: 'NATIONAL_INSURANCE_EMPLOYEE', label: 'National Insurance (Employee)', employeeShare: ni.employeeNI, employerShare: 0, basis: ni.basis },
      { type: 'NATIONAL_INSURANCE_EMPLOYER', label: 'National Insurance (Employer)', employeeShare: 0, employerShare: ni.employerNI, basis: ni.basis },
      { type: 'PENSION', label: 'Auto-Enrolment Pension', employeeShare: pensionEmployee, employerShare: pensionEmployer, basis: input.grossPay },
    ]
    return {
      lines,
      totalEmployeeDeduction: ni.employeeNI + pensionEmployee,
      totalEmployerContribution: ni.employerNI + pensionEmployer,
    }
  }

  computeTax(input: TaxInput): TaxResult {
    const { taxWithheld, annualTaxableIncome } = computePAYE(input.grossPay, input.payFrequency)
    return {
      taxableIncome: input.grossPay,
      taxWithheld,
      taxTableRef: 'HMRC_PAYE_2024_25',
      breakdownJson: { annualTaxableIncome, personalAllowance: 12_570 } as Record<string, number>,
    }
  }

  computeNetPay(gross: number, contributions: ContributionResult, tax: TaxResult, otherDeductions = 0, otherAdditions = 0): number {
    return Math.round((gross - contributions.totalEmployeeDeduction - tax.taxWithheld - otherDeductions + otherAdditions) * 100) / 100
  }

  validateEmployee(employee: EmployeeComplianceData): ValidationError[] {
    const errors: ValidationError[] = []
    if (!employee.governmentIds['NINO']) {
      errors.push({ field: 'NINO', message: 'National Insurance Number (NINO) is required', severity: 'error' })
    }
    return errors
  }

  validateCompany(company: CompanyComplianceData): ValidationError[] {
    const errors: ValidationError[] = []
    if (!company.registrationNumbers['PAYE_REF']) {
      errors.push({ field: 'PAYE_REF', message: 'HMRC PAYE Reference is required', severity: 'error' })
    }
    return errors
  }

  getFilingDeadlines(year: number): FilingDeadline[] {
    return [
      { filingType: 'P60', label: `P60 ${year}`, dueDate: new Date(year, 4, 31), period: `FY${year - 1}-${year}`, description: 'Annual P60 to all employees' },
      { filingType: 'P11D', label: `P11D ${year}`, dueDate: new Date(year, 6, 6), period: `FY${year - 1}-${year}`, description: 'Benefits and expenses for each employee' },
    ]
  }

  generateFilingReport(period: PayrollPeriodInput, entries: PayrollEntryInput[]): FilingReport {
    return {
      filingType: 'RTI_FPS',
      period: period.id,
      generatedAt: new Date(),
      dataJson: { employeeCount: entries.length, totalPAYE: entries.reduce((s, e) => s + e.taxComputation.taxWithheld, 0) },
      fileFormat: 'xml',
    }
  }

  getContributionLabels(): ContributionLabel[] {
    return [
      { type: 'NATIONAL_INSURANCE_EMPLOYEE', label: 'Employee NI', description: '8% (PT–UEL), 2% above UEL', paidBy: 'employee' },
      { type: 'NATIONAL_INSURANCE_EMPLOYER', label: 'Employer NI', description: '13.8% above Secondary Threshold', paidBy: 'employer' },
      { type: 'PENSION', label: 'Workplace Pension', description: 'Auto-Enrolment: 5% employee + 3% employer', paidBy: 'both' },
    ]
  }

  getTaxLabels(): TaxLabel[] {
    return [{ type: 'PAYE', label: 'PAYE', description: 'HMRC 2024-25 tax bands: 20%/40%/45%' }]
  }
}

export default UnitedKingdomPack
