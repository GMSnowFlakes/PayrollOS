import { describe, it, expect } from 'vitest'
import PhilippinesPack from '../src/index'

const pack = new PhilippinesPack()

describe('Philippines SSS', () => {
  it('computes SSS for 20000 monthly gross', () => {
    const result = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 20000,
      currency: 'PHP',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      governmentIds: { SSS: '01-2345678-9', PHILHEALTH: '12-345678901-2', PAGIBIG: '1234-5678-9012' },
    })
    const sss = result.lines.find(l => l.type === 'SSS')
    expect(sss).toBeDefined()
    expect(sss!.employeeShare).toBe(900)
    expect(sss!.employerShare).toBe(1900)
  })

  it('computes PhilHealth for 20000 monthly gross', () => {
    const result = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 20000,
      currency: 'PHP',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      governmentIds: { SSS: '01-2345678-9', PHILHEALTH: '12-345678901-2', PAGIBIG: '1234-5678-9012' },
    })
    const ph = result.lines.find(l => l.type === 'PHILHEALTH')
    expect(ph).toBeDefined()
    // 5% of 20000 = 1000, split equally = 500 each
    expect(ph!.employeeShare).toBe(500)
    expect(ph!.employerShare).toBe(500)
  })

  it('computes Pag-IBIG for 20000 monthly gross', () => {
    const result = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 20000,
      currency: 'PHP',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      governmentIds: { SSS: '01-2345678-9', PHILHEALTH: '12-345678901-2', PAGIBIG: '1234-5678-9012' },
    })
    const pib = result.lines.find(l => l.type === 'PAGIBIG')
    expect(pib).toBeDefined()
    expect(pib!.employeeShare).toBe(100)
    expect(pib!.employerShare).toBe(100)
  })
})

describe('Philippines TRAIN Tax', () => {
  it('returns 0 tax for annual income below 250000', () => {
    // Monthly gross 18000 = annual 216000 < 250000 exemption
    const result = pack.computeTax({
      employeeId: 'emp-1',
      grossPay: 18000,
      currency: 'PHP',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      ytdTaxWithheld: 0,
      totalDeductions: 1600,
    })
    expect(result.taxWithheld).toBe(0)
  })

  it('applies 20% bracket for income 250001-400000 annualized', () => {
    // Monthly gross 27084 = ~325000 annual, tax: 0 + 20% of (325000-250000) = 15000/12 = 1250/mo
    const result = pack.computeTax({
      employeeId: 'emp-1',
      grossPay: 27084,
      currency: 'PHP',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      ytdTaxWithheld: 0,
      totalDeductions: 0,
    })
    expect(result.taxWithheld).toBeGreaterThan(0)
    expect(result.taxTableRef).toBe('TRAIN_2025')
  })
})

describe('Philippines net pay', () => {
  it('computes net pay correctly', () => {
    const contributions = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 20000,
      currency: 'PHP',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      governmentIds: {},
    })
    const tax = pack.computeTax({
      employeeId: 'emp-1',
      grossPay: 20000,
      currency: 'PHP',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      ytdTaxWithheld: 0,
      totalDeductions: contributions.totalEmployeeDeduction,
    })
    const netPay = pack.computeNetPay(20000, contributions, tax)
    expect(netPay).toBeLessThan(20000)
    expect(netPay).toBeGreaterThan(0)
  })
})

describe('Philippines validation', () => {
  it('returns error when SSS number is missing', () => {
    const errors = pack.validateEmployee({
      employeeId: 'emp-1',
      governmentIds: {},
    })
    expect(errors.some(e => e.field === 'SSS')).toBe(true)
  })
})

describe('Philippines filing deadlines', () => {
  it('returns BIR deadlines for 2025', () => {
    const deadlines = pack.getFilingDeadlines(2025)
    expect(deadlines.length).toBeGreaterThan(0)
    expect(deadlines.some(d => d.filingType === 'BIR_1601C')).toBe(true)
  })
})
