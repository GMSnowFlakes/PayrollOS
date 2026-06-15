import { describe, it, expect } from 'vitest'
import SingaporePack from '../src/index'

const pack = new SingaporePack()

describe('Singapore CPF', () => {
  it('computes CPF at 20% employee + 17% employer for age <= 55', () => {
    const result = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 5000,
      currency: 'SGD',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      governmentIds: { NRIC: 'S1234567A' },
      age: 35,
    })
    const cpf = result.lines.find(l => l.type === 'CPF')
    expect(cpf).toBeDefined()
    expect(cpf!.employeeShare).toBe(1000)   // 20% of 5000
    expect(cpf!.employerShare).toBe(850)    // 17% of 5000
  })

  it('applies OW ceiling of 6800 for high earners', () => {
    const result = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 10000,
      currency: 'SGD',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      governmentIds: {},
      age: 35,
    })
    const cpf = result.lines.find(l => l.type === 'CPF')
    expect(cpf!.basis).toBe(6800)
    expect(cpf!.employeeShare).toBe(1360)  // 20% of 6800
  })

  it('uses lower rates for age 56-60', () => {
    const result = pack.computeContributions({
      employeeId: 'emp-1',
      grossPay: 5000,
      currency: 'SGD',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      governmentIds: {},
      age: 58,
    })
    const cpf = result.lines.find(l => l.type === 'CPF')
    expect(cpf!.employeeShare).toBe(750)   // 15% of 5000
    expect(cpf!.employerShare).toBe(725)   // 14.5% of 5000
  })
})

describe('Singapore IR8A', () => {
  it('returns IR8A filing deadline', () => {
    const deadlines = pack.getFilingDeadlines(2025)
    expect(deadlines.some(d => d.filingType === 'IR8A')).toBe(true)
  })
})

describe('Singapore IRAS', () => {
  it('returns 0 tax withheld (self-assessment)', () => {
    const result = pack.computeTax({
      employeeId: 'emp-1',
      grossPay: 5000,
      currency: 'SGD',
      payFrequency: 'MONTHLY',
      ytdGross: 0,
      ytdTaxWithheld: 0,
      totalDeductions: 0,
    })
    expect(result.taxWithheld).toBe(0)
    expect(result.taxTableRef).toBe('IRAS_NO_WITHHOLDING')
  })
})
