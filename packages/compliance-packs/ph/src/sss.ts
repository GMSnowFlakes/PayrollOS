// SSS Table 2023+ (effective Jan 2023)
// Source: SSS Circular 2022-033
// Simplified: employee = 4.5% of MSC, employer = 9.5% of MSC
// MSC = Monthly Salary Credit, capped at 30000

function getMSC(grossPay: number): number {
  if (grossPay < 4250) return 4000
  if (grossPay >= 29750) return 30000
  return Math.floor((grossPay + 249.99) / 500) * 500
}

export function computeSSS(grossPay: number): {
  employeeShare: number
  employerShare: number
  msc: number
} {
  const msc = getMSC(grossPay)
  const employeeShare = Math.round(msc * 0.045)
  const employerShare = Math.round(msc * 0.095)
  return { employeeShare, employerShare, msc }
}
