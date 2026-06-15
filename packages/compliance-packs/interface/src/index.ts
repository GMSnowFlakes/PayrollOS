// packages/compliance-packs/interface/src/index.ts

export interface ContributionInput {
  employeeId: string
  grossPay: number
  currency: string
  payFrequency: 'WEEKLY' | 'BIWEEKLY' | 'SEMIMONTHLY' | 'MONTHLY'
  ytdGross: number
  governmentIds: Record<string, string>
  age?: number
  employmentType?: 'REGULAR' | 'CASUAL' | 'CONTRACTUAL'
}

export interface ContributionLine {
  type: string
  label: string
  employeeShare: number
  employerShare: number
  basis: number
}

export interface ContributionResult {
  lines: ContributionLine[]
  totalEmployeeDeduction: number
  totalEmployerContribution: number
}

export interface TaxInput {
  employeeId: string
  grossPay: number
  currency: string
  payFrequency: 'WEEKLY' | 'BIWEEKLY' | 'SEMIMONTHLY' | 'MONTHLY'
  ytdGross: number
  ytdTaxWithheld: number
  totalDeductions: number
  exemptions?: number
  filingStatus?: string
  stateCode?: string
}

export interface TaxResult {
  taxableIncome: number
  taxWithheld: number
  taxTableRef: string
  breakdownJson: Record<string, number>
}

export interface EmployeeComplianceData {
  employeeId: string
  governmentIds: Record<string, string>
  nationality?: string
  employmentType?: string
  age?: number
}

export interface CompanyComplianceData {
  companyId: string
  registrationNumbers: Record<string, string>
  countryCode: string
}

export interface ValidationError {
  field: string
  message: string
  severity: 'error' | 'warning'
}

export interface FilingDeadline {
  filingType: string
  label: string
  dueDate: Date
  period: string
  description: string
}

export interface PayrollPeriodInput {
  id: string
  startDate: Date
  endDate: Date
  frequency: string
}

export interface PayrollEntryInput {
  employeeId: string
  grossPay: number
  netPay: number
  contributions: ContributionResult
  taxComputation: TaxResult
  lineItems: Array<{
    type: string
    label: string
    amount: number
    direction: 'ADD' | 'DEDUCT'
  }>
}

export interface FilingReport {
  filingType: string
  period: string
  generatedAt: Date
  dataJson: Record<string, unknown>
  fileFormat: 'json' | 'xml' | 'csv'
}

export interface ContributionLabel {
  type: string
  label: string
  description: string
  paidBy: 'employee' | 'employer' | 'both'
}

export interface TaxLabel {
  type: string
  label: string
  description: string
}

export interface CompliancePack {
  countryCode: string
  version: string
  effectiveDate: Date

  computeContributions(input: ContributionInput): ContributionResult
  computeTax(input: TaxInput): TaxResult
  computeNetPay(
    gross: number,
    contributions: ContributionResult,
    tax: TaxResult,
    otherDeductions?: number,
    otherAdditions?: number
  ): number

  validateEmployee(employee: EmployeeComplianceData): ValidationError[]
  validateCompany(company: CompanyComplianceData): ValidationError[]

  getFilingDeadlines(year: number): FilingDeadline[]
  generateFilingReport(
    period: PayrollPeriodInput,
    entries: PayrollEntryInput[]
  ): FilingReport

  getContributionLabels(): ContributionLabel[]
  getTaxLabels(): TaxLabel[]
}
