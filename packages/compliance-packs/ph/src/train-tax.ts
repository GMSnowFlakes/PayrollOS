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
  { min: 0,         max: 250_000,   fixedTax: 0,         rate: 0,    excess: 0 },
  { min: 250_001,   max: 400_000,   fixedTax: 0,         rate: 0.15, excess: 250_000 },
  { min: 400_001,   max: 800_000,   fixedTax: 22_500,    rate: 0.20, excess: 400_000 },
  { min: 800_001,   max: 2_000_000, fixedTax: 102_500,   rate: 0.25, excess: 800_000 },
  { min: 2_000_001, max: 8_000_000, fixedTax: 402_500,   rate: 0.30, excess: 2_000_000 },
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
