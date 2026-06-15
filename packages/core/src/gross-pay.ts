// packages/core/src/gross-pay.ts
import { toDecimal } from './lib/money'

export interface GrossPayInput {
  baseSalary: number
  payFrequency: 'WEEKLY' | 'BIWEEKLY' | 'SEMIMONTHLY' | 'MONTHLY'
  workingDays: number
  scheduledDays: number
  overtimeHours: number
  overtimeRateMultiplier: number
  allowances: Array<{ label: string; amount: number }>
  bonuses: Array<{ label: string; amount: number }>
}

export interface GrossPayResult {
  basePay: number
  overtimePay: number
  totalAllowances: number
  totalBonuses: number
  grossPay: number
  lineItems: Array<{ label: string; amount: number; direction: 'ADD' | 'DEDUCT' }>
}

export function computeGrossPay(input: GrossPayInput): GrossPayResult {
  const dailyRate = toDecimal(input.baseSalary / input.scheduledDays)
  const basePay = toDecimal(dailyRate * input.workingDays)

  const hourlyRate = toDecimal(dailyRate / 8)
  const overtimePay = toDecimal(
    hourlyRate * input.overtimeRateMultiplier * input.overtimeHours
  )

  const totalAllowances = input.allowances.reduce(
    (sum, a) => toDecimal(sum + a.amount),
    0
  )
  const totalBonuses = input.bonuses.reduce(
    (sum, b) => toDecimal(sum + b.amount),
    0
  )

  const grossPay = toDecimal(basePay + overtimePay + totalAllowances + totalBonuses)

  const lineItems = [
    { label: 'Basic Pay', amount: basePay, direction: 'ADD' as const },
    ...(overtimePay > 0 ? [{ label: 'Overtime Pay', amount: overtimePay, direction: 'ADD' as const }] : []),
    ...input.allowances.map(a => ({ label: a.label, amount: a.amount, direction: 'ADD' as const })),
    ...input.bonuses.map(b => ({ label: b.label, amount: b.amount, direction: 'ADD' as const })),
  ]

  return { basePay, overtimePay, totalAllowances, totalBonuses, grossPay, lineItems }
}
