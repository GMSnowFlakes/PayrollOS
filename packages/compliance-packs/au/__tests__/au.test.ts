import { describe, it, expect } from 'vitest'
import AustraliaPack from '../src/index'

const pack = new AustraliaPack()

describe('Australia Superannuation', () => {
  it('computes 11.5% super guarantee on OTE', () => {
    const result = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 5000,
      currency: 'AUD',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      governmentIds: { TFN: '123456789' },
    })
    const super_ = result.lines.find(l => l.type === 'SUPERANNUATION')
    expect(super_).toBeDefined()
    expect(super_!.employerShare).toBeCloseTo(575, 0)  // 11.5% of 5000
    expect(super_!.employeeShare).toBe(0)
  })
})

describe('Australia PAYG', () => {
  it('computes PAYG withholding for resident earning 5000/month', () => {
    const result = pack.computeTax({
      employeeId: 'emp-1',
      grossPay: 5000,
      currency: 'AUD',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      ytdTaxWithheld: 0,
      totalDeductions: 0,
    })
    expect(result.taxWithheld).toBeGreaterThan(0)
    expect(result.taxTableRef).toBe('ATO_PAYG_2025')
  })

  it('returns 0 tax for income below tax-free threshold (18200 annual)', () => {
    const result = pack.computeTax({
      employeeId: 'emp-1',
      grossPay: 1400,     // ~16800 annual — under 18200 threshold
      currency: 'AUD',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      ytdTaxWithheld: 0,
      totalDeductions: 0,
    })
    expect(result.taxWithheld).toBe(0)
  })
})
