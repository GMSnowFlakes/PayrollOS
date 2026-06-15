// State income tax rates 2025 — top 10 states by population

interface StateTaxConfig {
  name: string
  rate: number | null  // null = bracket-based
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
  TX: { name: 'Texas', rate: 0 },
  FL: { name: 'Florida', rate: 0 },
  NY: { name: 'New York', rate: null, brackets: [
    { min: 0,         max: 17_150,    rate: 0.04 },
    { min: 17_151,    max: 23_600,    rate: 0.045 },
    { min: 23_601,    max: 27_900,    rate: 0.0525 },
    { min: 27_901,    max: 161_550,   rate: 0.0585 },
    { min: 161_551,   max: 323_200,   rate: 0.0625 },
    { min: 323_201,   max: 2_155_350, rate: 0.0685 },
    { min: 2_155_351, max: 5_000_000, rate: 0.0965 },
    { min: 5_000_001, max: null,      rate: 0.103 },
  ]},
  IL: { name: 'Illinois', rate: 0.0495 },
  PA: { name: 'Pennsylvania', rate: 0.0307 },
  OH: { name: 'Ohio', rate: null, brackets: [
    { min: 0,       max: 26_050,  rate: 0 },
    { min: 26_051,  max: 100_000, rate: 0.02765 },
    { min: 100_001, max: null,    rate: 0.03990 },
  ]},
  GA: { name: 'Georgia', rate: 0.0549 },
  NC: { name: 'North Carolina', rate: 0.045 },
  MI: { name: 'Michigan', rate: 0.0425 },
  WA: { name: 'Washington', rate: 0 },
}

export function computeStateTax(
  grossPay: number,
  payFrequency: string,
  stateCode: string
): number {
  const config = STATE_TAX_CONFIG[stateCode]
  if (!config) return 0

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
