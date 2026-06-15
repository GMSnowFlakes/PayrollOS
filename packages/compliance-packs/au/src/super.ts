// Super Guarantee Rate: 11.5% FY2024-25
// Employer only — no mandatory employee share
// Source: ATO SGR 2024

const SUPER_RATE_2025 = 0.115

export function computeSuper(grossPay: number): {
  employerShare: number
  basis: number
} {
  return {
    employerShare: Math.round(grossPay * SUPER_RATE_2025 * 100) / 100,
    basis: grossPay,
  }
}
