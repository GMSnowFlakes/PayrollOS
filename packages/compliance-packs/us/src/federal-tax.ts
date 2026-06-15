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
    { min: 0,        max: 11_925,   fixedTax: 0,          rate: 0.10 },
    { min: 11_926,   max: 48_475,   fixedTax: 1_192.50,   rate: 0.12 },
    { min: 48_476,   max: 103_350,  fixedTax: 5_578.50,   rate: 0.22 },
    { min: 103_351,  max: 197_300,  fixedTax: 17_651.00,  rate: 0.24 },
    { min: 197_301,  max: 250_525,  fixedTax: 40_199.00,  rate: 0.32 },
    { min: 250_526,  max: 626_350,  fixedTax: 57_231.00,  rate: 0.35 },
    { min: 626_351,  max: null,     fixedTax: 188_769.75, rate: 0.37 },
  ],
  MARRIED_JOINTLY: [
    { min: 0,        max: 23_850,   fixedTax: 0,           rate: 0.10 },
    { min: 23_851,   max: 96_950,   fixedTax: 2_385.00,    rate: 0.12 },
    { min: 96_951,   max: 206_700,  fixedTax: 11_157.00,   rate: 0.22 },
    { min: 206_701,  max: 394_600,  fixedTax: 35_302.00,   rate: 0.24 },
    { min: 394_601,  max: 501_050,  fixedTax: 80_398.00,   rate: 0.32 },
    { min: 501_051,  max: 751_600,  fixedTax: 114_462.00,  rate: 0.35 },
    { min: 751_601,  max: null,     fixedTax: 202_154.50,  rate: 0.37 },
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
