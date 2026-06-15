import { describe, it, expect } from 'vitest'
import UnitedStatesPack from '../src/index'

const pack = new UnitedStatesPack()

describe('US FICA', () => {
  it('computes Social Security for wage under 168600 annual limit', () => {
    const result = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 5000,
      currency: 'USD',
      payFrequency: 'BIWEEKLY',
      ytdGross: 0,
      governmentIds: { SSN: '123-45-6789' },
    })
    const ss = result.lines.find(l => l.type === 'SOCIAL_SECURITY')
    expect(ss).toBeDefined()
    expect(ss!.employeeShare).toBeCloseTo(310, 0)   // 6.2% of 5000
    expect(ss!.employerShare).toBeCloseTo(310, 0)
  })

  it('computes Medicare without additional Medicare tax', () => {
    const result = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 5000,
      currency: 'USD',
      payFrequency: 'BIWEEKLY',
      ytdGross: 0,
      governmentIds: {},
    })
    const medicare = result.lines.find(l => l.type === 'MEDICARE')
    expect(medicare).toBeDefined()
    expect(medicare!.employeeShare).toBeCloseTo(72.5, 0)   // 1.45% of 5000
  })

  it('stops Social Security at 168600 annual wage base', () => {
    const result = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 5000,
      currency: 'USD',
      payFrequency: 'BIWEEKLY',
      ytdGross: 168600,
      governmentIds: {},
    })
    const ss = result.lines.find(l => l.type === 'SOCIAL_SECURITY')
    expect(ss!.employeeShare).toBe(0)
  })
})

describe('US Federal Tax', () => {
  it('computes federal withholding for single filer', () => {
    const result = pack.computeTax({
      employeeId: 'emp-1',
      grossPay: 5000,
      currency: 'USD',
      payFrequency: 'BIWEEKLY',
      ytdGross: 0,
      ytdTaxWithheld: 0,
      totalDeductions: 620,
      filingStatus: 'SINGLE',
    })
    expect(result.taxWithheld).toBeGreaterThan(0)
    expect(result.taxTableRef).toBe('IRS_2025_PUBLICATION_15T')
  })
})
