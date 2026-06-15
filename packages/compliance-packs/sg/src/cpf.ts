// CPF Contribution Rates 2025 — for Singapore Citizens and PRs
// Source: CPF Board contribution rate tables
// Rates vary by age bracket

interface CPFRateBracket {
  maxAge: number
  employeeRate: number
  employerRate: number
}

// Ordinary Wage (OW) ceiling: $6,800/month
const OW_CEILING = 6_800

const CPF_RATE_BRACKETS: CPFRateBracket[] = [
  { maxAge: 55,  employeeRate: 0.20,  employerRate: 0.17 },
  { maxAge: 60,  employeeRate: 0.15,  employerRate: 0.145 },
  { maxAge: 65,  employeeRate: 0.115, employerRate: 0.115 },
  { maxAge: 70,  employeeRate: 0.075, employerRate: 0.075 },
  { maxAge: 999, employeeRate: 0.05,  employerRate: 0.05 },
]

function getRates(age: number): CPFRateBracket {
  return CPF_RATE_BRACKETS.find(b => age <= b.maxAge) ?? CPF_RATE_BRACKETS[CPF_RATE_BRACKETS.length - 1]!
}

export function computeCPF(grossPay: number, age: number): {
  employeeShare: number
  employerShare: number
  basis: number
} {
  const basis = Math.min(grossPay, OW_CEILING)
  const rates = getRates(age)
  return {
    employeeShare: Math.round(basis * rates.employeeRate * 100) / 100,
    employerShare: Math.round(basis * rates.employerRate * 100) / 100,
    basis,
  }
}
