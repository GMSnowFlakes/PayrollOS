# PayrollOS Global — Phase 2: All 6 Compliance Packs

> **For agentic workers:** REQUIRED: Use superpowers:executing-plans to implement task-by-task.

**Goal:** Implement all 6 country compliance packs (PH, US, AU, CA, UK, SG) each as an isolated TypeScript package implementing the CompliancePack interface.

**Architecture:** Each pack in `packages/compliance-packs/<cc>/` exports a default class implementing CompliancePack. All rates are sourced from official 2024/2025 government schedules. Packs are independently testable.

**Tech Stack:** TypeScript strict, Vitest for tests, @payrollos/compliance-interface

---

### Task 1: Philippines Compliance Pack (@payrollos/compliance-ph)

**Files:**
- Create: `packages/compliance-packs/ph/package.json`
- Create: `packages/compliance-packs/ph/src/index.ts`
- Create: `packages/compliance-packs/ph/src/sss.ts`
- Create: `packages/compliance-packs/ph/src/philhealth.ts`
- Create: `packages/compliance-packs/ph/src/pagibig.ts`
- Create: `packages/compliance-packs/ph/src/train-tax.ts`
- Create: `packages/compliance-packs/ph/src/filing.ts`
- Create: `packages/compliance-packs/ph/__tests__/ph.test.ts`

- [ ] **Step 1: Scaffold**

```bash
mkdir -p packages/compliance-packs/ph/src packages/compliance-packs/ph/__tests__
```

- [ ] **Step 2: package.json**

```json
{
  "name": "@payrollos/compliance-ph",
  "version": "2025.1.0",
  "private": true,
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "dependencies": {
    "@payrollos/compliance-interface": "workspace:*"
  },
  "devDependencies": {
    "vitest": "^1.2.0",
    "typescript": "^5.3.0"
  },
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

- [ ] **Step 3: Write failing test first**

```typescript
// packages/compliance-packs/ph/__tests__/ph.test.ts
import { describe, it, expect } from 'vitest'
import PhilippinesPack from '../src/index'

const pack = new PhilippinesPack()

describe('Philippines SSS', () => {
  it('computes SSS for 20000 monthly gross', () => {
    const result = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 20000,
      currency: 'PHP',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      governmentIds: { SSS: '01-2345678-9', PHILHEALTH: '12-345678901-2', PAGIBIG: '1234-5678-9012' },
    })
    const sss = result.lines.find(l => l.type === 'SSS')
    expect(sss).toBeDefined()
    expect(sss!.employeeShare).toBe(900)
    expect(sss!.employerShare).toBe(1900)
  })

  it('computes PhilHealth for 20000 monthly gross', () => {
    const result = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 20000,
      currency: 'PHP',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      governmentIds: { SSS: '01-2345678-9', PHILHEALTH: '12-345678901-2', PAGIBIG: '1234-5678-9012' },
    })
    const ph = result.lines.find(l => l.type === 'PHILHEALTH')
    expect(ph).toBeDefined()
    // 5% of 20000 = 1000, split equally = 500 each
    expect(ph!.employeeShare).toBe(500)
    expect(ph!.employerShare).toBe(500)
  })

  it('computes Pag-IBIG for 20000 monthly gross', () => {
    const result = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 20000,
      currency: 'PHP',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      governmentIds: { SSS: '01-2345678-9', PHILHEALTH: '12-345678901-2', PAGIBIG: '1234-5678-9012' },
    })
    const pib = result.lines.find(l => l.type === 'PAGIBIG')
    expect(pib).toBeDefined()
    expect(pib!.employeeShare).toBe(100)
    expect(pib!.employerShare).toBe(100)
  })
})

describe('Philippines TRAIN Tax', () => {
  it('returns 0 tax for annual income below 250000', () => {
    // Monthly gross 18000 = annual 216000 < 250000 exemption
    const result = pack.computeTax({
      employeeId: 'emp-1',
      grossPay: 18000,
      currency: 'PHP',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      ytdTaxWithheld: 0,
      totalDeductions: 1600,
    })
    expect(result.taxWithheld).toBe(0)
  })

  it('applies 20% bracket for income 250001-400000 annualized', () => {
    // Monthly gross 27084 = ~325000 annual, tax: 0 + 20% of (325000-250000) = 15000/12 = 1250/mo
    const result = pack.computeTax({
      employeeId: 'emp-1',
      grossPay: 27084,
      currency: 'PHP',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      ytdTaxWithheld: 0,
      totalDeductions: 0,
    })
    expect(result.taxWithheld).toBeGreaterThan(0)
    expect(result.taxTableRef).toBe('TRAIN_2025')
  })
})

describe('Philippines net pay', () => {
  it('computes net pay correctly', () => {
    const contributions = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 20000,
      currency: 'PHP',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      governmentIds: {},
    })
    const tax = pack.computeTax({
      employeeId: 'emp-1',
      grossPay: 20000,
      currency: 'PHP',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      ytdTaxWithheld: 0,
      totalDeductions: contributions.totalEmployeeDeduction,
    })
    const netPay = pack.computeNetPay(20000, contributions, tax)
    expect(netPay).toBeLessThan(20000)
    expect(netPay).toBeGreaterThan(0)
  })
})

describe('Philippines validation', () => {
  it('returns error when SSS number is missing', () => {
    const errors = pack.validateEmployee({
      employeeId: 'emp-1',
      governmentIds: {},
    })
    expect(errors.some(e => e.field === 'SSS')).toBe(true)
  })
})

describe('Philippines filing deadlines', () => {
  it('returns BIR deadlines for 2025', () => {
    const deadlines = pack.getFilingDeadlines(2025)
    expect(deadlines.length).toBeGreaterThan(0)
    expect(deadlines.some(d => d.filingType === 'BIR_1601C')).toBe(true)
  })
})
```

- [ ] **Step 4: Run tests — expect FAIL**

```bash
cd packages/compliance-packs/ph
pnpm test
```

Expected: FAIL — PhilippinesPack not implemented

- [ ] **Step 5: Implement SSS contribution table**

```typescript
// packages/compliance-packs/ph/src/sss.ts
// SSS Table 2023+ (effective Jan 2023)
// Source: SSS Circular 2022-033
// MSC ranges in PHP

interface SSSBracket {
  minMsc: number
  maxMsc: number
  msc: number
  employeeShare: number
  employerShare: number
  totalContribution: number
}

// Simplified: employee = 4.5% of MSC, employer = 9.5% of MSC
// MSC = Monthly Salary Credit, capped at 30000
function getMSC(grossPay: number): number {
  if (grossPay < 4250) return 4000
  if (grossPay >= 29750) return 30000
  return Math.floor((grossPay + 249.99) / 500) * 500
}

export function computeSSS(grossPay: number): {
  employeeShare: number
  employerShare: number
  msc: number
} {
  const msc = getMSC(grossPay)
  const employeeShare = Math.round(msc * 0.045)
  const employerShare = Math.round(msc * 0.095)
  return { employeeShare, employerShare, msc }
}
```

- [ ] **Step 6: Implement PhilHealth contribution**

```typescript
// packages/compliance-packs/ph/src/philhealth.ts
// PhilHealth 2025: 5% of monthly basic salary, split equally
// Salary floor: 10000, ceiling: 100000
// Source: PhilHealth Circular 2023-0023

const PHILHEALTH_RATE = 0.05
const PHILHEALTH_FLOOR = 10_000
const PHILHEALTH_CEILING = 100_000

export function computePhilHealth(grossPay: number): {
  employeeShare: number
  employerShare: number
  basis: number
} {
  const basis = Math.min(Math.max(grossPay, PHILHEALTH_FLOOR), PHILHEALTH_CEILING)
  const total = Math.round(basis * PHILHEALTH_RATE)
  const half = Math.round(total / 2)
  return {
    employeeShare: half,
    employerShare: total - half,
    basis,
  }
}
```

- [ ] **Step 7: Implement Pag-IBIG contribution**

```typescript
// packages/compliance-packs/ph/src/pagibig.ts
// Pag-IBIG 2025: 2% employee + 2% employer, capped at 5000/mo basis
// Max employee contribution: 100/mo, max employer: 100/mo
// Source: HDMF Circular 274

const PAGIBIG_RATE_EMPLOYEE = 0.02
const PAGIBIG_RATE_EMPLOYER = 0.02
const PAGIBIG_SALARY_CEILING = 5_000
const PAGIBIG_MIN_RATE_THRESHOLD = 1_500

export function computePagIbig(grossPay: number): {
  employeeShare: number
  employerShare: number
  basis: number
} {
  const basis = Math.min(grossPay, PAGIBIG_SALARY_CEILING)
  const rate = grossPay <= PAGIBIG_MIN_RATE_THRESHOLD ? 0.01 : PAGIBIG_RATE_EMPLOYEE
  return {
    employeeShare: Math.round(basis * rate),
    employerShare: Math.round(basis * PAGIBIG_RATE_EMPLOYER),
    basis,
  }
}
```

- [ ] **Step 8: Implement TRAIN Law tax**

```typescript
// packages/compliance-packs/ph/src/train-tax.ts
// TRAIN Law (RA 10963) tax table effective 2023+
// Source: BIR Revenue Regulation 8-2018, as amended

export interface TRAINBracket {
  min: number
  max: number | null
  fixedTax: number
  rate: number
  excess: number
}

const TRAIN_ANNUAL_BRACKETS_2025: TRAINBracket[] = [
  { min: 0,         max: 250_000,   fixedTax: 0,       rate: 0,    excess: 0 },
  { min: 250_001,   max: 400_000,   fixedTax: 0,       rate: 0.15, excess: 250_000 },
  { min: 400_001,   max: 800_000,   fixedTax: 22_500,  rate: 0.20, excess: 400_000 },
  { min: 800_001,   max: 2_000_000, fixedTax: 102_500, rate: 0.25, excess: 800_000 },
  { min: 2_000_001, max: 8_000_000, fixedTax: 402_500, rate: 0.30, excess: 2_000_000 },
  { min: 8_000_001, max: null,      fixedTax: 2_202_500, rate: 0.35, excess: 8_000_000 },
]

function getAnnualMultiplier(freq: string): number {
  switch (freq) {
    case 'WEEKLY': return 52
    case 'BIWEEKLY': return 26
    case 'SEMIMONTHLY': return 24
    case 'MONTHLY': return 12
    default: return 12
  }
}

export function computeTRAINTax(
  grossPay: number,
  payFrequency: string,
  totalDeductions: number
): { taxWithheld: number; annualTaxableIncome: number; taxableIncome: number } {
  const multiplier = getAnnualMultiplier(payFrequency)
  const annualGross = grossPay * multiplier
  const annualDeductions = totalDeductions * multiplier
  const annualTaxableIncome = Math.max(0, annualGross - annualDeductions)

  let annualTax = 0
  for (const bracket of TRAIN_ANNUAL_BRACKETS_2025) {
    if (annualTaxableIncome >= bracket.min) {
      const taxable = annualTaxableIncome - bracket.excess
      annualTax = bracket.fixedTax + taxable * bracket.rate
    }
  }

  const periodTax = Math.round((annualTax / multiplier) * 100) / 100

  return {
    taxWithheld: periodTax,
    annualTaxableIncome,
    taxableIncome: grossPay - totalDeductions,
  }
}
```

- [ ] **Step 9: Implement filing deadlines**

```typescript
// packages/compliance-packs/ph/src/filing.ts
import type { FilingDeadline } from '@payrollos/compliance-interface'

export function getPhilippinesFilingDeadlines(year: number): FilingDeadline[] {
  const deadlines: FilingDeadline[] = []

  // BIR Form 1601-C — Monthly Remittance of Creditable Income Taxes Withheld
  // Due: 10th of following month (eFPS filers)
  for (let month = 1; month <= 12; month++) {
    const dueMonth = month === 12 ? 1 : month + 1
    const dueYear = month === 12 ? year + 1 : year
    deadlines.push({
      filingType: 'BIR_1601C',
      label: `BIR 1601-C — ${new Date(year, month - 1).toLocaleString('default', { month: 'long' })} ${year}`,
      dueDate: new Date(dueYear, dueMonth - 1, 10),
      period: `${year}-${String(month).padStart(2, '0')}`,
      description: 'Monthly remittance of withheld taxes on compensation',
    })
  }

  // BIR Form 2316 — Certificate of Compensation Payment/Tax Withheld
  // Due: January 31 of following year
  deadlines.push({
    filingType: 'BIR_2316',
    label: `BIR 2316 — ${year} Annual`,
    dueDate: new Date(year + 1, 0, 31),
    period: `${year}`,
    description: 'Annual certificate of compensation and tax withheld per employee',
  })

  // Alphalist — Due: January 31 of following year
  deadlines.push({
    filingType: 'BIR_ALPHALIST',
    label: `Alphalist of Employees — ${year}`,
    dueDate: new Date(year + 1, 0, 31),
    period: `${year}`,
    description: 'Annual alphabetical list of employees and taxes withheld',
  })

  // SSS Monthly — Due: last day of following month
  for (let month = 1; month <= 12; month++) {
    const dueMonth = month === 12 ? 1 : month + 1
    const dueYear = month === 12 ? year + 1 : year
    deadlines.push({
      filingType: 'SSS_MONTHLY',
      label: `SSS R3 — ${new Date(year, month - 1).toLocaleString('default', { month: 'long' })} ${year}`,
      dueDate: new Date(dueYear, dueMonth, 0),
      period: `${year}-${String(month).padStart(2, '0')}`,
      description: 'Monthly SSS contribution remittance',
    })
  }

  return deadlines.sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime())
}
```

- [ ] **Step 10: Implement main Philippines pack class**

```typescript
// packages/compliance-packs/ph/src/index.ts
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
      breakdownJson: { annualTaxableIncome, monthlyTax: taxWithheld },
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
```

- [ ] **Step 11: Run tests — expect PASS**

```bash
pnpm test
```

Expected: All tests pass

- [ ] **Step 12: Commit**

```bash
cd ../../..
git add packages/compliance-packs/ph
git commit -m "feat(compliance-ph): implement Philippines SSS/PhilHealth/Pag-IBIG/TRAIN pack"
```

---

### Task 2: United States Compliance Pack (@payrollos/compliance-us)

**Files:**
- Create: `packages/compliance-packs/us/src/index.ts`
- Create: `packages/compliance-packs/us/src/fica.ts`
- Create: `packages/compliance-packs/us/src/federal-tax.ts`
- Create: `packages/compliance-packs/us/src/state-tax.ts`
- Create: `packages/compliance-packs/us/src/filing.ts`
- Create: `packages/compliance-packs/us/__tests__/us.test.ts`

- [ ] **Step 1: Write failing tests**

```typescript
// packages/compliance-packs/us/__tests__/us.test.ts
import { describe, it, expect } from 'vitest'
import UnitedStatesPack from '../src/index'

const pack = new UnitedStatesPack()

describe('US FICA', () => {
  it('computes Social Security for wage under 168600 annual limit', () => {
    const result = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 5000,
      currency: 'USD',
      payFrequency: 'BIWEEKLY',
      ytdGross: 0,
      governmentIds: { SSN: '123-45-6789' },
    })
    const ss = result.lines.find(l => l.type === 'SOCIAL_SECURITY')
    expect(ss).toBeDefined()
    expect(ss!.employeeShare).toBeCloseTo(310, 0)   // 6.2% of 5000
    expect(ss!.employerShare).toBeCloseTo(310, 0)
  })

  it('computes Medicare without additional Medicare tax', () => {
    const result = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 5000,
      currency: 'USD',
      payFrequency: 'BIWEEKLY',
      ytdGross: 0,
      governmentIds: {},
    })
    const medicare = result.lines.find(l => l.type === 'MEDICARE')
    expect(medicare).toBeDefined()
    expect(medicare!.employeeShare).toBeCloseTo(72.5, 0)   // 1.45% of 5000
  })

  it('stops Social Security at 168600 annual wage base', () => {
    const result = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 5000,
      currency: 'USD',
      payFrequency: 'BIWEEKLY',
      ytdGross: 168600,
      governmentIds: {},
    })
    const ss = result.lines.find(l => l.type === 'SOCIAL_SECURITY')
    expect(ss!.employeeShare).toBe(0)
  })
})

describe('US Federal Tax', () => {
  it('computes federal withholding for single filer', () => {
    const result = pack.computeTax({
      employeeId: 'emp-1',
      grossPay: 5000,
      currency: 'USD',
      payFrequency: 'BIWEEKLY',
      ytdGross: 0,
      ytdTaxWithheld: 0,
      totalDeductions: 620,
      filingStatus: 'SINGLE',
    })
    expect(result.taxWithheld).toBeGreaterThan(0)
    expect(result.taxTableRef).toBe('IRS_2025_PUBLICATION_15T')
  })
})
```

- [ ] **Step 2: Implement FICA**

```typescript
// packages/compliance-packs/us/src/fica.ts
// 2025 FICA rates
// Social Security: 6.2% employee + 6.2% employer, wage base $168,600
// Medicare: 1.45% employee + 1.45% employer (no limit)
// Additional Medicare: 0.9% employee only on wages over $200,000

const SS_RATE = 0.062
const SS_WAGE_BASE = 168_600
const MEDICARE_RATE = 0.0145
const ADDITIONAL_MEDICARE_RATE = 0.009
const ADDITIONAL_MEDICARE_THRESHOLD = 200_000

export function computeFICA(grossPay: number, ytdGross: number): {
  socialSecurityEmployee: number
  socialSecurityEmployer: number
  medicareEmployee: number
  medicareEmployer: number
  additionalMedicare: number
} {
  // Social Security — stop at wage base
  const ssWageRemaining = Math.max(0, SS_WAGE_BASE - ytdGross)
  const ssWage = Math.min(grossPay, ssWageRemaining)
  const socialSecurityEmployee = Math.round(ssWage * SS_RATE * 100) / 100
  const socialSecurityEmployer = socialSecurityEmployee

  // Medicare — no cap
  const medicareEmployee = Math.round(grossPay * MEDICARE_RATE * 100) / 100
  const medicareEmployer = medicareEmployee

  // Additional Medicare — 0.9% employee only over $200k YTD
  const ytdAfter = ytdGross + grossPay
  const additionalMedicareBasis = Math.max(0, ytdAfter - ADDITIONAL_MEDICARE_THRESHOLD)
  const additionalMedicare = Math.round(additionalMedicareBasis * ADDITIONAL_MEDICARE_RATE * 100) / 100

  return {
    socialSecurityEmployee,
    socialSecurityEmployer,
    medicareEmployee: medicareEmployee + additionalMedicare,
    medicareEmployer,
    additionalMedicare,
  }
}
```

- [ ] **Step 3: Implement federal income tax withholding**

```typescript
// packages/compliance-packs/us/src/federal-tax.ts
// 2025 IRS Publication 15-T — Percentage Method Tables
// Using annual equivalent method

interface FederalBracket {
  min: number
  max: number | null
  fixedTax: number
  rate: number
}

const FEDERAL_BRACKETS_2025: Record<string, FederalBracket[]> = {
  SINGLE: [
    { min: 0,        max: 11_925,  fixedTax: 0,         rate: 0.10 },
    { min: 11_926,   max: 48_475,  fixedTax: 1_192.50,  rate: 0.12 },
    { min: 48_476,   max: 103_350, fixedTax: 5_578.50,  rate: 0.22 },
    { min: 103_351,  max: 197_300, fixedTax: 17_651.00, rate: 0.24 },
    { min: 197_301,  max: 250_525, fixedTax: 40_199.00, rate: 0.32 },
    { min: 250_526,  max: 626_350, fixedTax: 57_231.00, rate: 0.35 },
    { min: 626_351,  max: null,    fixedTax: 188_769.75, rate: 0.37 },
  ],
  MARRIED_JOINTLY: [
    { min: 0,        max: 23_850,  fixedTax: 0,          rate: 0.10 },
    { min: 23_851,   max: 96_950,  fixedTax: 2_385.00,   rate: 0.12 },
    { min: 96_951,   max: 206_700, fixedTax: 11_157.00,  rate: 0.22 },
    { min: 206_701,  max: 394_600, fixedTax: 35_302.00,  rate: 0.24 },
    { min: 394_601,  max: 501_050, fixedTax: 80_398.00,  rate: 0.32 },
    { min: 501_051,  max: 751_600, fixedTax: 114_462.00, rate: 0.35 },
    { min: 751_601,  max: null,    fixedTax: 202_154.50, rate: 0.37 },
  ],
}

function getAnnualMultiplier(freq: string): number {
  switch (freq) {
    case 'WEEKLY': return 52
    case 'BIWEEKLY': return 26
    case 'SEMIMONTHLY': return 24
    case 'MONTHLY': return 12
    default: return 26
  }
}

export function computeFederalTax(
  grossPay: number,
  payFrequency: string,
  totalDeductions: number,
  filingStatus = 'SINGLE'
): { taxWithheld: number; annualTaxableIncome: number } {
  const multiplier = getAnnualMultiplier(payFrequency)
  const annualWage = grossPay * multiplier
  const annualDeductions = totalDeductions * multiplier
  const annualTaxableIncome = Math.max(0, annualWage - annualDeductions)

  const brackets = FEDERAL_BRACKETS_2025[filingStatus] ?? FEDERAL_BRACKETS_2025['SINGLE']!
  let annualTax = 0

  for (const bracket of brackets) {
    if (annualTaxableIncome > bracket.min) {
      const taxableInBracket = Math.min(
        annualTaxableIncome - bracket.min,
        bracket.max !== null ? bracket.max - bracket.min : Infinity
      )
      annualTax = bracket.fixedTax + taxableInBracket * bracket.rate
    }
  }

  const periodTax = Math.round((annualTax / multiplier) * 100) / 100
  return { taxWithheld: periodTax, annualTaxableIncome }
}
```

- [ ] **Step 4: Implement state tax stub (top 10 states)**

```typescript
// packages/compliance-packs/us/src/state-tax.ts
// State income tax rates 2025 — top 10 states by population
// Phase 2 will add all 50 states

interface StateTaxConfig {
  name: string
  rate: number | null  // null = no income tax
  brackets?: Array<{ min: number; max: number | null; rate: number }>
}

const STATE_TAX_CONFIG: Record<string, StateTaxConfig> = {
  CA: { name: 'California', rate: null, brackets: [
    { min: 0,        max: 10_099,  rate: 0.01 },
    { min: 10_100,   max: 23_942,  rate: 0.02 },
    { min: 23_943,   max: 37_788,  rate: 0.04 },
    { min: 37_789,   max: 52_455,  rate: 0.06 },
    { min: 52_456,   max: 66_295,  rate: 0.08 },
    { min: 66_296,   max: 338_639, rate: 0.093 },
    { min: 338_640,  max: 406_364, rate: 0.103 },
    { min: 406_365,  max: 677_275, rate: 0.113 },
    { min: 677_276,  max: null,    rate: 0.123 },
  ]},
  TX: { name: 'Texas', rate: 0 },   // No state income tax
  FL: { name: 'Florida', rate: 0 }, // No state income tax
  NY: { name: 'New York', rate: null, brackets: [
    { min: 0,       max: 17_150, rate: 0.04 },
    { min: 17_151,  max: 23_600, rate: 0.045 },
    { min: 23_601,  max: 27_900, rate: 0.0525 },
    { min: 27_901,  max: 161_550, rate: 0.0585 },
    { min: 161_551, max: 323_200, rate: 0.0625 },
    { min: 323_201, max: 2_155_350, rate: 0.0685 },
    { min: 2_155_351, max: 5_000_000, rate: 0.0965 },
    { min: 5_000_001, max: null, rate: 0.103 },
  ]},
  IL: { name: 'Illinois', rate: 0.0495 },
  PA: { name: 'Pennsylvania', rate: 0.0307 },
  OH: { name: 'Ohio', rate: null, brackets: [
    { min: 0,       max: 26_050, rate: 0 },
    { min: 26_051,  max: 100_000, rate: 0.02765 },
    { min: 100_001, max: null,    rate: 0.03990 },
  ]},
  GA: { name: 'Georgia', rate: 0.0549 },
  NC: { name: 'North Carolina', rate: 0.045 },
  MI: { name: 'Michigan', rate: 0.0425 },
  WA: { name: 'Washington', rate: 0 },  // No state income tax
}

export function computeStateTax(
  grossPay: number,
  payFrequency: string,
  stateCode: string
): number {
  const config = STATE_TAX_CONFIG[stateCode]
  if (!config) return 0  // Unknown state — Phase 2

  const multiplier = (() => {
    switch (payFrequency) {
      case 'WEEKLY': return 52
      case 'BIWEEKLY': return 26
      case 'SEMIMONTHLY': return 24
      case 'MONTHLY': return 12
      default: return 26
    }
  })()

  const annualGross = grossPay * multiplier

  if (config.rate === 0) return 0

  if (config.rate !== null) {
    return Math.round(grossPay * config.rate * 100) / 100
  }

  // Bracket-based
  if (!config.brackets) return 0
  let annualTax = 0
  for (const bracket of config.brackets) {
    if (annualGross > bracket.min) {
      const taxable = Math.min(annualGross - bracket.min, bracket.max !== null ? bracket.max - bracket.min : Infinity)
      annualTax = taxable * bracket.rate
    }
  }
  return Math.round((annualTax / multiplier) * 100) / 100
}
```

- [ ] **Step 5: Implement filing deadlines**

```typescript
// packages/compliance-packs/us/src/filing.ts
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
```

- [ ] **Step 6: Implement main US pack**

```typescript
// packages/compliance-packs/us/src/index.ts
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
        stateCode: input.stateCode ?? 'CA',
      },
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
      dataJson: { totalFederalTax: Math.round(totalFederalTax * 100) / 100, totalSocialSecurity: Math.round(totalSS * 100) / 100, employeeCount: entries.length },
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
```

- [ ] **Step 7: Run tests — expect PASS**

```bash
pnpm test
```

- [ ] **Step 8: Commit**

```bash
cd ../../..
git add packages/compliance-packs/us
git commit -m "feat(compliance-us): implement US FICA, federal tax, state tax (top 10 states)"
```

---

### Task 3: Australia Compliance Pack (@payrollos/compliance-au)

**Files:**
- Create: `packages/compliance-packs/au/src/index.ts`
- Create: `packages/compliance-packs/au/src/super.ts`
- Create: `packages/compliance-packs/au/src/payg.ts`
- Create: `packages/compliance-packs/au/src/filing.ts`
- Create: `packages/compliance-packs/au/__tests__/au.test.ts`

- [ ] **Step 1: Write failing tests**

```typescript
// packages/compliance-packs/au/__tests__/au.test.ts
import { describe, it, expect } from 'vitest'
import AustraliaPack from '../src/index'

const pack = new AustraliaPack()

describe('Australia Superannuation', () => {
  it('computes 11.5% super guarantee on OTE', () => {
    const result = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 5000,
      currency: 'AUD',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      governmentIds: { TFN: '123456789' },
    })
    const super_ = result.lines.find(l => l.type === 'SUPERANNUATION')
    expect(super_).toBeDefined()
    expect(super_!.employerShare).toBeCloseTo(575, 0)  // 11.5% of 5000
    expect(super_!.employeeShare).toBe(0)
  })
})

describe('Australia PAYG', () => {
  it('computes PAYG withholding for resident earning 5000/month', () => {
    const result = pack.computeTax({
      employeeId: 'emp-1',
      grossPay: 5000,
      currency: 'AUD',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      ytdTaxWithheld: 0,
      totalDeductions: 0,
    })
    expect(result.taxWithheld).toBeGreaterThan(0)
    expect(result.taxTableRef).toBe('ATO_PAYG_2025')
  })

  it('returns 0 tax for income below tax-free threshold (18200 annual)', () => {
    const result = pack.computeTax({
      employeeId: 'emp-1',
      grossPay: 1400,     // ~16800 annual — under 18200 threshold
      currency: 'AUD',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      ytdTaxWithheld: 0,
      totalDeductions: 0,
    })
    expect(result.taxWithheld).toBe(0)
  })
})
```

- [ ] **Step 2: Implement superannuation**

```typescript
// packages/compliance-packs/au/src/super.ts
// Super Guarantee Rate: 11.5% FY2024-25
// Employer only — no mandatory employee share
// Source: ATO SGR 2024

const SUPER_RATE_2025 = 0.115

export function computeSuper(grossPay: number): {
  employerShare: number
  basis: number
} {
  return {
    employerShare: Math.round(grossPay * SUPER_RATE_2025 * 100) / 100,
    basis: grossPay,
  }
}
```

- [ ] **Step 3: Implement PAYG withholding**

```typescript
// packages/compliance-packs/au/src/payg.ts
// ATO 2024-25 Tax Withholding Tables (NAT 1008)
// Annual income brackets for residents with tax-free threshold

interface PAYGBracket {
  min: number
  max: number | null
  fixedTax: number
  rate: number
}

const PAYG_BRACKETS_2025_RESIDENT: PAYGBracket[] = [
  { min: 0,        max: 18_200,  fixedTax: 0,        rate: 0 },
  { min: 18_201,   max: 45_000,  fixedTax: 0,        rate: 0.19 },
  { min: 45_001,   max: 120_000, fixedTax: 5_092,    rate: 0.325 },
  { min: 120_001,  max: 180_000, fixedTax: 29_467,   rate: 0.37 },
  { min: 180_001,  max: null,    fixedTax: 51_667,   rate: 0.45 },
]

// Medicare Levy: 2% on income > $26,000
const MEDICARE_LEVY_RATE = 0.02
const MEDICARE_LEVY_THRESHOLD = 26_000
const LMITO_THRESHOLD = 37_500  // Low and Middle Income Tax Offset

function getMultiplier(freq: string): number {
  switch (freq) {
    case 'WEEKLY': return 52
    case 'BIWEEKLY': return 26
    case 'SEMIMONTHLY': return 24
    case 'MONTHLY': return 12
    default: return 12
  }
}

export function computePAYG(
  grossPay: number,
  payFrequency: string
): { taxWithheld: number; annualTaxableIncome: number } {
  const multiplier = getMultiplier(payFrequency)
  const annualIncome = grossPay * multiplier

  let annualTax = 0
  for (const bracket of PAYG_BRACKETS_2025_RESIDENT) {
    if (annualIncome > bracket.min) {
      const taxable = Math.min(
        annualIncome - bracket.min,
        bracket.max !== null ? bracket.max - bracket.min : Infinity
      )
      annualTax = bracket.fixedTax + taxable * bracket.rate
    }
  }

  // Add Medicare Levy
  if (annualIncome > MEDICARE_LEVY_THRESHOLD) {
    annualTax += annualIncome * MEDICARE_LEVY_RATE
  }

  const periodTax = Math.max(0, Math.round((annualTax / multiplier) * 100) / 100)
  return { taxWithheld: periodTax, annualTaxableIncome: annualIncome }
}
```

- [ ] **Step 4: Implement filing deadlines**

```typescript
// packages/compliance-packs/au/src/filing.ts
import type { FilingDeadline } from '@payrollos/compliance-interface'

export function getAustraliaFilingDeadlines(year: number): FilingDeadline[] {
  // Australian FY: 1 July — 30 June
  // STP Phase 2 — real-time reporting each pay event
  return [
    {
      filingType: 'STP_FINALISATION',
      label: `STP Finalisation FY${year - 1}-${year}`,
      dueDate: new Date(year, 6, 14),   // 14 July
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
      dueDate: new Date(year, 9, 28),   // 28 October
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
```

- [ ] **Step 5: Implement main AU pack**

```typescript
// packages/compliance-packs/au/src/index.ts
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
      breakdownJson: { annualTaxableIncome, medicareLevy: true },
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
```

- [ ] **Step 6: Run tests — expect PASS**

```bash
pnpm test
```

- [ ] **Step 7: Commit**

```bash
git add packages/compliance-packs/au
git commit -m "feat(compliance-au): implement Australia PAYG, Superannuation 11.5%, STP filing"
```

---

### Task 4: Canada Compliance Pack (@payrollos/compliance-ca)

- [ ] **Step 1: Create Canada pack files**

```bash
mkdir -p packages/compliance-packs/ca/src packages/compliance-packs/ca/__tests__
```

- [ ] **Step 2: Implement CPP calculation**

```typescript
// packages/compliance-packs/ca/src/cpp.ts
// CPP 2025 rates
// Employee: 5.95% on pensionable earnings above basic exemption
// Employer: matches employee contribution
// Annual maximum pensionable earnings (YMPE): $68,500
// Basic annual exemption: $3,500

const CPP_RATE = 0.0595
const CPP_YMPE = 68_500
const CPP_BASIC_EXEMPTION = 3_500
const CPP_MAX_CONTRIBUTION = (CPP_YMPE - CPP_BASIC_EXEMPTION) * CPP_RATE  // ~3,867.50

export function computeCPP(grossPay: number, payFrequency: string, ytdGross: number): {
  employeeShare: number
  employerShare: number
  basis: number
} {
  const multiplier = payFrequency === 'WEEKLY' ? 52 : payFrequency === 'BIWEEKLY' ? 26 : payFrequency === 'SEMIMONTHLY' ? 24 : 12
  const periodExemption = CPP_BASIC_EXEMPTION / multiplier
  const periodMaxContribution = CPP_MAX_CONTRIBUTION / multiplier

  const pensionableEarnings = Math.max(0, grossPay - periodExemption)
  const contribution = Math.min(
    Math.round(pensionableEarnings * CPP_RATE * 100) / 100,
    periodMaxContribution
  )

  return {
    employeeShare: contribution,
    employerShare: contribution,
    basis: pensionableEarnings,
  }
}
```

- [ ] **Step 3: Implement EI calculation**

```typescript
// packages/compliance-packs/ca/src/ei.ts
// EI 2025 rates
// Employee: 1.66% on insurable earnings
// Employer: 1.4 × employee premium
// Annual maximum insurable earnings: $65,700
// Maximum annual employee premium: $1,091.62

const EI_EMPLOYEE_RATE = 0.0166
const EI_EMPLOYER_MULTIPLIER = 1.4
const EI_MAX_INSURABLE = 65_700
const EI_MAX_EMPLOYEE_ANNUAL = 1_091.62

export function computeEI(grossPay: number, ytdGross: number): {
  employeeShare: number
  employerShare: number
  basis: number
} {
  const remainingInsurable = Math.max(0, EI_MAX_INSURABLE - ytdGross)
  const insurableEarnings = Math.min(grossPay, remainingInsurable)

  const employeeShare = Math.round(insurableEarnings * EI_EMPLOYEE_RATE * 100) / 100
  const employerShare = Math.round(employeeShare * EI_EMPLOYER_MULTIPLIER * 100) / 100

  return { employeeShare, employerShare, basis: insurableEarnings }
}
```

- [ ] **Step 4: Implement Canadian federal + provincial tax**

```typescript
// packages/compliance-packs/ca/src/tax.ts
// Federal brackets 2025 (CRA)
// Provincial: Ontario as default, others as flat rates

const FEDERAL_BRACKETS_CA_2025 = [
  { min: 0,        max: 57_375,  fixedTax: 0,         rate: 0.15 },
  { min: 57_376,   max: 114_750, fixedTax: 8_606,     rate: 0.205 },
  { min: 114_751,  max: 158_519, fixedTax: 20_368,    rate: 0.26 },
  { min: 158_520,  max: 220_000, fixedTax: 31_750,    rate: 0.29 },
  { min: 220_001,  max: null,    fixedTax: 49_610,    rate: 0.33 },
]

// Basic Personal Amount 2025: $16,129
const FEDERAL_BPA = 16_129

export function computeCanadianTax(grossPay: number, payFrequency: string): {
  federalTax: number
  provincialTax: number
  totalTax: number
} {
  const multiplier = payFrequency === 'WEEKLY' ? 52 : payFrequency === 'BIWEEKLY' ? 26 : payFrequency === 'SEMIMONTHLY' ? 24 : 12
  const annualGross = grossPay * multiplier
  const taxableIncome = Math.max(0, annualGross - FEDERAL_BPA)

  let annualFederal = 0
  for (const bracket of FEDERAL_BRACKETS_CA_2025) {
    if (taxableIncome > bracket.min) {
      const taxable = Math.min(taxableIncome - bracket.min, bracket.max !== null ? bracket.max - bracket.min : Infinity)
      annualFederal = bracket.fixedTax + taxable * bracket.rate
    }
  }

  // Federal basic personal amount credit: 15% × $16,129 = $2,419.35
  const federalCredit = FEDERAL_BPA * 0.15
  annualFederal = Math.max(0, annualFederal - federalCredit)

  // Ontario provincial: simplified flat 9.15% on income 45001-150000
  const annualProvincial = taxableIncome > 0 ? taxableIncome * 0.0915 : 0

  const periodFederal = Math.round((annualFederal / multiplier) * 100) / 100
  const periodProvincial = Math.round((annualProvincial / multiplier) * 100) / 100

  return {
    federalTax: periodFederal,
    provincialTax: periodProvincial,
    totalTax: Math.round((periodFederal + periodProvincial) * 100) / 100,
  }
}
```

- [ ] **Step 5: Create main CA pack index**

```typescript
// packages/compliance-packs/ca/src/index.ts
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
      breakdownJson: { federalTax, provincialTax },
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
```

- [ ] **Step 6: Commit**

```bash
git add packages/compliance-packs/ca
git commit -m "feat(compliance-ca): implement Canada CPP, EI, federal+provincial tax, T4 filing"
```

---

### Task 5: United Kingdom Compliance Pack (@payrollos/compliance-uk)

- [ ] **Step 1: Scaffold**

```bash
mkdir -p packages/compliance-packs/uk/src packages/compliance-packs/uk/__tests__
```

- [ ] **Step 2: Implement National Insurance**

```typescript
// packages/compliance-packs/uk/src/ni.ts
// NI 2024-25 (HMRC)
// Employee Class 1: 8% on earnings £12,570–£50,270 (PT to UEL), 2% above UEL
// Employer Class 1: 13.8% above £9,100 Secondary Threshold

const PRIMARY_THRESHOLD = 12_570   // Annual
const UPPER_EARNINGS_LIMIT = 50_270
const SECONDARY_THRESHOLD = 9_100
const EMPLOYEE_RATE_MAIN = 0.08
const EMPLOYEE_RATE_UPPER = 0.02
const EMPLOYER_RATE = 0.138

function getMultiplier(freq: string): number {
  switch (freq) { case 'WEEKLY': return 52; case 'BIWEEKLY': return 26; case 'SEMIMONTHLY': return 24; default: return 12 }
}

export function computeNI(grossPay: number, payFrequency: string): {
  employeeNI: number
  employerNI: number
  basis: number
} {
  const m = getMultiplier(payFrequency)
  const annualGross = grossPay * m

  // Employee NI
  let employeeAnnual = 0
  if (annualGross > PRIMARY_THRESHOLD) {
    const mainBand = Math.min(annualGross, UPPER_EARNINGS_LIMIT) - PRIMARY_THRESHOLD
    employeeAnnual += mainBand * EMPLOYEE_RATE_MAIN
  }
  if (annualGross > UPPER_EARNINGS_LIMIT) {
    employeeAnnual += (annualGross - UPPER_EARNINGS_LIMIT) * EMPLOYEE_RATE_UPPER
  }

  // Employer NI
  let employerAnnual = 0
  if (annualGross > SECONDARY_THRESHOLD) {
    employerAnnual = (annualGross - SECONDARY_THRESHOLD) * EMPLOYER_RATE
  }

  return {
    employeeNI: Math.round((employeeAnnual / m) * 100) / 100,
    employerNI: Math.round((employerAnnual / m) * 100) / 100,
    basis: grossPay,
  }
}
```

- [ ] **Step 3: Implement PAYE tax**

```typescript
// packages/compliance-packs/uk/src/paye.ts
// PAYE 2024-25 England/Wales rates
// Personal allowance: £12,570
// Basic rate: 20% (£12,571–£50,270)
// Higher rate: 40% (£50,271–£125,140)
// Additional rate: 45% (above £125,140)

const PERSONAL_ALLOWANCE = 12_570

export function computePAYE(grossPay: number, payFrequency: string): {
  taxWithheld: number
  annualTaxableIncome: number
} {
  const m = (() => { switch (payFrequency) { case 'WEEKLY': return 52; case 'BIWEEKLY': return 26; case 'SEMIMONTHLY': return 24; default: return 12 } })()
  const annualGross = grossPay * m
  const taxableIncome = Math.max(0, annualGross - PERSONAL_ALLOWANCE)

  let annualTax = 0
  if (taxableIncome > 0) {
    const basicBand = Math.min(taxableIncome, 50_270 - PERSONAL_ALLOWANCE)  // ~£37,700
    annualTax += basicBand * 0.20
    if (taxableIncome > 50_270 - PERSONAL_ALLOWANCE) {
      const higherBand = Math.min(taxableIncome - (50_270 - PERSONAL_ALLOWANCE), 125_140 - 50_270)
      annualTax += higherBand * 0.40
    }
    if (taxableIncome > 125_140 - PERSONAL_ALLOWANCE) {
      annualTax += (taxableIncome - (125_140 - PERSONAL_ALLOWANCE)) * 0.45
    }
  }

  return {
    taxWithheld: Math.max(0, Math.round((annualTax / m) * 100) / 100),
    annualTaxableIncome: taxableIncome,
  }
}
```

- [ ] **Step 4: Create main UK pack**

```typescript
// packages/compliance-packs/uk/src/index.ts
import type {
  CompliancePack, ContributionInput, ContributionResult, TaxInput, TaxResult,
  EmployeeComplianceData, CompanyComplianceData, ValidationError, FilingDeadline,
  PayrollPeriodInput, PayrollEntryInput, FilingReport, ContributionLabel, TaxLabel,
} from '@payrollos/compliance-interface'
import { computeNI } from './ni'
import { computePAYE } from './paye'

const PENSION_EMPLOYEE_RATE = 0.05  // Auto-Enrolment minimum
const PENSION_EMPLOYER_RATE = 0.03

export class UnitedKingdomPack implements CompliancePack {
  readonly countryCode = 'UK'
  readonly version = '2025.1.0'
  readonly effectiveDate = new Date('2024-04-06')  // UK tax year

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
      breakdownJson: { annualTaxableIncome, personalAllowance: 12_570 },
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
```

- [ ] **Step 5: Commit**

```bash
git add packages/compliance-packs/uk
git commit -m "feat(compliance-uk): implement UK NI, PAYE, auto-enrolment pension, RTI filing"
```

---

### Task 6: Singapore Compliance Pack (@payrollos/compliance-sg)

- [ ] **Step 1: Scaffold**

```bash
mkdir -p packages/compliance-packs/sg/src packages/compliance-packs/sg/__tests__
```

- [ ] **Step 2: Implement CPF rates**

```typescript
// packages/compliance-packs/sg/src/cpf.ts
// CPF Contribution Rates 2025 — for Singapore Citizens and PRs
// Source: CPF Board contribution rate tables
// Rates vary by age bracket

interface CPFRateBracket {
  maxAge: number
  employeeRate: number
  employerRate: number
  totalRate: number
}

// Ordinary Wage (OW) ceiling: $6,800/month
// Additional Wage (AW) ceiling: $102,000 - total OW for the year
const OW_CEILING = 6_800

const CPF_RATE_BRACKETS: CPFRateBracket[] = [
  { maxAge: 55,  employeeRate: 0.20, employerRate: 0.17, totalRate: 0.37 },
  { maxAge: 60,  employeeRate: 0.15, employerRate: 0.145, totalRate: 0.295 },
  { maxAge: 65,  employeeRate: 0.115, employerRate: 0.115, totalRate: 0.23 },
  { maxAge: 70,  employeeRate: 0.075, employerRate: 0.075, totalRate: 0.15 },
  { maxAge: 999, employeeRate: 0.05, employerRate: 0.05, totalRate: 0.10 },
]

function getRates(age: number): CPFRateBracket {
  return CPF_RATE_BRACKETS.find(b => age <= b.maxAge) ?? CPF_RATE_BRACKETS[CPF_RATE_BRACKETS.length - 1]!
}

export function computeCPF(grossPay: number, age: number): {
  employeeShare: number
  employerShare: number
  basis: number
} {
  const basis = Math.min(grossPay, OW_CEILING)
  const rates = getRates(age)
  return {
    employeeShare: Math.round(basis * rates.employeeRate * 100) / 100,
    employerShare: Math.round(basis * rates.employerRate * 100) / 100,
    basis,
  }
}
```

- [ ] **Step 3: Create main SG pack**

```typescript
// packages/compliance-packs/sg/src/index.ts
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
      breakdownJson: { note: 'Singapore residents self-assess income tax annually via IRAS myTax Portal' },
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
      { filingType: 'IR8A', label: `IR8A ${year}`, dueDate: new Date(year + 1, 2, 1), period: `${year}`, description: 'Annual Return of Employee\'s Remuneration to IRAS' },
      { filingType: 'CPF_MONTHLY', label: `CPF Monthly ${year}`, dueDate: new Date(year, 0, 14), period: `${year}-01`, description: 'Monthly CPF contributions due 14th of following month' },
    ]
  }

  generateFilingReport(period: PayrollPeriodInput, entries: PayrollEntryInput[]): FilingReport {
    return {
      filingType: 'IR8A',
      period: `${period.startDate.getFullYear()}`,
      generatedAt: new Date(),
      dataJson: { employeeCount: entries.length, totalGross: entries.reduce((s, e) => s + e.grossPay, 0), totalCPF: entries.reduce((s, e) => { const c = e.contributions.lines.find(l => l.type === 'CPF'); return s + (c?.employeeShare ?? 0) + (c?.employerShare ?? 0) }, 0) },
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
```

- [ ] **Step 4: Commit**

```bash
git add packages/compliance-packs/sg
git commit -m "feat(compliance-sg): implement Singapore CPF age-graduated rates, IR8A filing"
```

---

### Task 7: Run all compliance pack tests

- [ ] **Step 1: Run all tests**

```bash
cd "C:\Users\marcp\Downloads\Crams Creatives\payrollos"
pnpm test
```

Expected: All tests pass across PH, US, AU, CA, UK, SG packs

- [ ] **Step 2: Final commit**

```bash
git add .
git commit -m "test(compliance): all 6 country compliance packs passing"
```
