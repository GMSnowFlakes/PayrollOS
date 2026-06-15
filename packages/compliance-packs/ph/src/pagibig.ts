// Pag-IBIG 2025: 2% employee + 2% employer, capped at 5000/mo basis
// Max employee contribution: 100/mo, max employer: 100/mo
// Source: HDMF Circular 274

const PAGIBIG_RATE_EMPLOYEE = 0.02
const PAGIBIG_RATE_EMPLOYER = 0.02
const PAGIBIG_SALARY_CEILING = 5_000
const PAGIBIG_MIN_RATE_THRESHOLD = 1_500

export function computePagIbig(grossPay: number): {
  employeeShare: number
  employerShare: number
  basis: number
} {
  const basis = Math.min(grossPay, PAGIBIG_SALARY_CEILING)
  const rate = grossPay <= PAGIBIG_MIN_RATE_THRESHOLD ? 0.01 : PAGIBIG_RATE_EMPLOYEE
  return {
    employeeShare: Math.round(basis * rate),
    employerShare: Math.round(basis * PAGIBIG_RATE_EMPLOYER),
    basis,
  }
}
