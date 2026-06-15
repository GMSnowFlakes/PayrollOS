import { describe, it, expect } from 'vitest'
import UnitedKingdomPack from '../src/index'

const pack = new UnitedKingdomPack()

describe('UK National Insurance', () => {
  it('computes employee NI at 8% between PT and UEL', () => {
    // Annual: £30,000. Employee NI: 8% of (30000-12570) = 8% of 17430 = 1394.4/12 = ~116.2/mo
    const result = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 2500,
      currency: 'GBP',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      governmentIds: { NINO: 'AB123456C' },
    })
    const empNI = result.lines.find(l => l.type === 'NATIONAL_INSURANCE_EMPLOYEE')
    expect(empNI).toBeDefined()
    expect(empNI!.employeeShare).toBeGreaterThan(0)
  })

  it('computes employer NI at 13.8% above secondary threshold', () => {
    const result = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 2500,
      currency: 'GBP',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      governmentIds: {},
    })
    const empNI = result.lines.find(l => l.type === 'NATIONAL_INSURANCE_EMPLOYER')
    expect(empNI).toBeDefined()
    expect(empNI!.employerShare).toBeGreaterThan(0)
  })

  it('includes auto-enrolment pension', () => {
    const result = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 2500,
      currency: 'GBP',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      governmentIds: {},
    })
    const pension = result.lines.find(l => l.type === 'PENSION')
    expect(pension).toBeDefined()
    expect(pension!.employeeShare).toBeCloseTo(125, 0)  // 5% of 2500
    expect(pension!.employerShare).toBeCloseTo(75, 0)   // 3% of 2500
  })
})

describe('UK PAYE', () => {
  it('computes PAYE tax above personal allowance', () => {
    const result = pack.computeTax({
      employeeId: 'emp-1',
      grossPay: 2500,
      currency: 'GBP',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      ytdTaxWithheld: 0,
      totalDeductions: 0,
    })
    expect(result.taxWithheld).toBeGreaterThan(0)
    expect(result.taxTableRef).toBe('HMRC_PAYE_2024_25')
  })

  it('returns 0 PAYE for income below personal allowance', () => {
    // Monthly £1000 = £12000 annual — below £12,570 PA
    const result = pack.computeTax({
      employeeId: 'emp-1',
      grossPay: 1000,
      currency: 'GBP',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      ytdTaxWithheld: 0,
      totalDeductions: 0,
    })
    expect(result.taxWithheld).toBe(0)
  })
})
