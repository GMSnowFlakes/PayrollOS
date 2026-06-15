import { describe, it, expect } from 'vitest'
import CanadaPack from '../src/index'

const pack = new CanadaPack()

describe('Canada CPP', () => {
  it('computes CPP at 5.95% on pensionable earnings', () => {
    const result = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 5000,
      currency: 'CAD',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      governmentIds: { SIN: '123-456-789' },
    })
    const cpp = result.lines.find(l => l.type === 'CPP')
    expect(cpp).toBeDefined()
    expect(cpp!.employeeShare).toBeGreaterThan(0)
    expect(cpp!.employerShare).toBe(cpp!.employeeShare)
  })
})

describe('Canada EI', () => {
  it('computes EI at 1.66% employee rate', () => {
    const result = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 5000,
      currency: 'CAD',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      governmentIds: {},
    })
    const ei = result.lines.find(l => l.type === 'EI')
    expect(ei).toBeDefined()
    expect(ei!.employeeShare).toBeCloseTo(83, 0)  // 1.66% of 5000
    expect(ei!.employerShare).toBeCloseTo(116.2, 0)  // 1.4x employee
  })
})

describe('Canada Federal Tax', () => {
  it('computes combined federal and provincial tax', () => {
    const result = pack.computeTax({
      employeeId: 'emp-1',
      grossPay: 5000,
      currency: 'CAD',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      ytdTaxWithheld: 0,
      totalDeductions: 0,
    })
    expect(result.taxWithheld).toBeGreaterThan(0)
    expect(result.taxTableRef).toBe('CRA_T4032_2025')
  })
})
