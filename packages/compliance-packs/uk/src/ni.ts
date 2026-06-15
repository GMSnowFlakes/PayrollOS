// NI 2024-25 (HMRC)
// Employee Class 1: 8% on earnings £12,570–£50,270 (PT to UEL), 2% above UEL
// Employer Class 1: 13.8% above £9,100 Secondary Threshold

const PRIMARY_THRESHOLD = 12_570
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

  let employeeAnnual = 0
  if (annualGross > PRIMARY_THRESHOLD) {
    const mainBand = Math.min(annualGross, UPPER_EARNINGS_LIMIT) - PRIMARY_THRESHOLD
    employeeAnnual += mainBand * EMPLOYEE_RATE_MAIN
  }
  if (annualGross > UPPER_EARNINGS_LIMIT) {
    employeeAnnual += (annualGross - UPPER_EARNINGS_LIMIT) * EMPLOYEE_RATE_UPPER
  }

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
