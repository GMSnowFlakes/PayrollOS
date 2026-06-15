// ATO 2024-25 Tax Withholding Tables (NAT 1008)
// Annual income brackets for residents with tax-free threshold

interface PAYGBracket {
  min: number
  max: number | null
  fixedTax: number
  rate: number
}

const PAYG_BRACKETS_2025_RESIDENT: PAYGBracket[] = [
  { min: 0,       max: 18_200,  fixedTax: 0,      rate: 0 },
  { min: 18_201,  max: 45_000,  fixedTax: 0,      rate: 0.19 },
  { min: 45_001,  max: 120_000, fixedTax: 5_092,  rate: 0.325 },
  { min: 120_001, max: 180_000, fixedTax: 29_467, rate: 0.37 },
  { min: 180_001, max: null,    fixedTax: 51_667, rate: 0.45 },
]

const MEDICARE_LEVY_RATE = 0.02
const MEDICARE_LEVY_THRESHOLD = 26_000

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

  if (annualIncome > MEDICARE_LEVY_THRESHOLD) {
    annualTax += annualIncome * MEDICARE_LEVY_RATE
  }

  const periodTax = Math.max(0, Math.round((annualTax / multiplier) * 100) / 100)
  return { taxWithheld: periodTax, annualTaxableIncome: annualIncome }
}
