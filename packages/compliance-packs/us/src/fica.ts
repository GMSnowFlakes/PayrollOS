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
  const medicareBase = Math.round(grossPay * MEDICARE_RATE * 100) / 100
  const medicareEmployer = medicareBase

  // Additional Medicare — 0.9% employee only over $200k YTD
  const ytdAfter = ytdGross + grossPay
  const additionalMedicareBasis = Math.max(0, ytdAfter - ADDITIONAL_MEDICARE_THRESHOLD)
  const additionalMedicare = Math.round(additionalMedicareBasis * ADDITIONAL_MEDICARE_RATE * 100) / 100

  return {
    socialSecurityEmployee,
    socialSecurityEmployer,
    medicareEmployee: medicareBase + additionalMedicare,
    medicareEmployer,
    additionalMedicare,
  }
}
