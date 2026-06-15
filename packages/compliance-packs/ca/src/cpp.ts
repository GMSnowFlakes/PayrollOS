// CPP 2025 rates
// Employee: 5.95% on pensionable earnings above basic exemption
// Employer: matches employee contribution
// Annual maximum pensionable earnings (YMPE): $68,500
// Basic annual exemption: $3,500

const CPP_RATE = 0.0595
const CPP_YMPE = 68_500
const CPP_BASIC_EXEMPTION = 3_500
const CPP_MAX_CONTRIBUTION = (CPP_YMPE - CPP_BASIC_EXEMPTION) * CPP_RATE  // ~3,867.50

export function computeCPP(grossPay: number, payFrequency: string, _ytdGross: number): {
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
