// EI 2025 rates
// Employee: 1.66% on insurable earnings
// Employer: 1.4 × employee premium
// Annual maximum insurable earnings: $65,700

const EI_EMPLOYEE_RATE = 0.0166
const EI_EMPLOYER_MULTIPLIER = 1.4
const EI_MAX_INSURABLE = 65_700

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
