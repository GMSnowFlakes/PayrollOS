// PhilHealth 2025: 5% of monthly basic salary, split equally
// Salary floor: 10000, ceiling: 100000
// Source: PhilHealth Circular 2023-0023

const PHILHEALTH_RATE = 0.05
const PHILHEALTH_FLOOR = 10_000
const PHILHEALTH_CEILING = 100_000

export function computePhilHealth(grossPay: number): {
  employeeShare: number
  employerShare: number
  basis: number
} {
  const basis = Math.min(Math.max(grossPay, PHILHEALTH_FLOOR), PHILHEALTH_CEILING)
  const total = Math.round(basis * PHILHEALTH_RATE)
  const half = Math.round(total / 2)
  return {
    employeeShare: half,
    employerShare: total - half,
    basis,
  }
}
