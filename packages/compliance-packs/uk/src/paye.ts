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
    const basicBand = Math.min(taxableIncome, 50_270 - PERSONAL_ALLOWANCE)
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
