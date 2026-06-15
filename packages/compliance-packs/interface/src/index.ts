// @payrollos/compliance-interface
// Shared types for all country compliance packs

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

export interface ContributionInput {
  employeeId: string
  grossPay: number
  currency: string
  payFrequency: string
  ytdGross: number
  governmentIds: Record<string, string>
  age?: number
  stateCode?: string
}

export interface TaxInput {
  employeeId: string
  grossPay: number
  currency: string
  payFrequency: string
  ytdGross: number
  ytdTaxWithheld: number
  totalDeductions: number
  filingStatus?: string
  stateCode?: string
}

export interface TaxResult {
  taxableIncome: number
  taxWithheld: number
  taxTableRef: string
  breakdownJson: Record<string, unknown>
}

export interface ValidationError {
  field: string
  message: string
  severity: 'error' | 'warning' | 'info'
}

export interface EmployeeComplianceData {
  employeeId: string
  governmentIds: Record<string, string>
  dateOfBirth?: Date
  residencyStatus?: string
}

export interface CompanyComplianceData {
  companyId: string
  registrationNumbers: Record<string, string>
  stateCode?: string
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
}

export interface PayrollEntryInput {
  employeeId: string
  grossPay: number
  contributions: ContributionResult
  taxComputation: TaxResult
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
  readonly countryCode: string
  readonly version: string
  readonly effectiveDate: Date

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
  generateFilingReport(period: PayrollPeriodInput, entries: PayrollEntryInput[]): FilingReport

  getContributionLabels(): ContributionLabel[]
  getTaxLabels(): TaxLabel[]
}
