// Federal brackets 2025 (CRA)
// Provincial: Ontario simplified

const FEDERAL_BRACKETS_CA_2025 = [
  { min: 0,       max: 57_375,  fixedTax: 0,      rate: 0.15 },
  { min: 57_376,  max: 114_750, fixedTax: 8_606,  rate: 0.205 },
  { min: 114_751, max: 158_519, fixedTax: 20_368, rate: 0.26 },
  { min: 158_520, max: 220_000, fixedTax: 31_750, rate: 0.29 },
  { min: 220_001, max: null,    fixedTax: 49_610, rate: 0.33 },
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

  // Ontario provincial: simplified 9.15%
  const annualProvincial = taxableIncome > 0 ? taxableIncome * 0.0915 : 0

  const periodFederal = Math.round((annualFederal / multiplier) * 100) / 100
  const periodProvincial = Math.round((annualProvincial / multiplier) * 100) / 100

  return {
    federalTax: periodFederal,
    provincialTax: periodProvincial,
    totalTax: Math.round((periodFederal + periodProvincial) * 100) / 100,
  }
}
