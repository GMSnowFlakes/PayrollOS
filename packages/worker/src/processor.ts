// packages/worker/src/processor.ts
import { Job } from 'bullmq'
import { prisma } from '@payrollos/db'
import { computeGrossPay, type PayrollJobPayload } from '@payrollos/core'
import type { CompliancePack } from '@payrollos/compliance-interface'

async function loadCompliancePack(countryCode: string): Promise<CompliancePack> {
  const packMap: Record<string, () => Promise<{ default: CompliancePack }>> = {
    PH: () => import('@payrollos/compliance-ph') as Promise<{ default: CompliancePack }>,
    US: () => import('@payrollos/compliance-us') as Promise<{ default: CompliancePack }>,
    AU: () => import('@payrollos/compliance-au') as Promise<{ default: CompliancePack }>,
    CA: () => import('@payrollos/compliance-ca') as Promise<{ default: CompliancePack }>,
    UK: () => import('@payrollos/compliance-uk') as Promise<{ default: CompliancePack }>,
    SG: () => import('@payrollos/compliance-sg') as Promise<{ default: CompliancePack }>,
  }
  const loader = packMap[countryCode]
  if (!loader) throw new Error(`No compliance pack for country: ${countryCode}`)
  const mod = await loader()
  return mod.default
}

export async function processPayrollRun(job: Job<PayrollJobPayload>): Promise<void> {
  const { payrollRunId, companyId } = job.data

  await prisma.payrollRun.update({
    where: { id: payrollRunId },
    data: { status: 'PROCESSING' },
  })

  try {
    const company = await prisma.company.findUniqueOrThrow({ where: { id: companyId } })
    const pack = await loadCompliancePack(company.countryCode)

    const period = await prisma.payrollPeriod.findFirstOrThrow({
      where: { payrollRuns: { some: { id: payrollRunId } } },
    })

    const employees = await prisma.employee.findMany({
      where: { companyId, status: 'ACTIVE', deletedAt: null },
      include: {
        profile: true,
        compensationHistory: { orderBy: { effectiveDate: 'desc' }, take: 1 },
        governmentIds: true,
        attendanceRecords: {
          where: {
            date: { gte: period.startDate, lte: period.endDate },
          },
        },
      },
    })

    await prisma.payrollPeriod.update({
      where: { id: period.id },
      data: { status: 'LOCKED' },
    })

    for (const employee of employees) {
      const compensation = employee.compensationHistory[0]
      if (!compensation) continue

      const workingDays = employee.attendanceRecords.length
      const scheduledDays = period.frequency === 'MONTHLY' ? 22 : 11

      const grossResult = computeGrossPay({
        baseSalary: Number(compensation.baseSalary),
        payFrequency: compensation.payFrequency,
        workingDays: workingDays || scheduledDays,
        scheduledDays,
        overtimeHours: 0,
        overtimeRateMultiplier: 1.25,
        allowances: [],
        bonuses: [],
      })

      const govIds = Object.fromEntries(
        employee.governmentIds.map(g => [g.idType, g.idNumber])
      )

      const contributions = pack.computeContributions({
        employeeId: employee.id,
        grossPay: grossResult.grossPay,
        currency: company.currency,
        payFrequency: compensation.payFrequency,
        ytdGross: 0,
        governmentIds: govIds,
      })

      const tax = pack.computeTax({
        employeeId: employee.id,
        grossPay: grossResult.grossPay,
        currency: company.currency,
        payFrequency: compensation.payFrequency,
        ytdGross: 0,
        ytdTaxWithheld: 0,
        totalDeductions: contributions.totalEmployeeDeduction,
      })

      const netPay = pack.computeNetPay(grossResult.grossPay, contributions, tax)

      const entry = await prisma.payrollEntry.create({
        data: {
          payrollRunId,
          employeeId: employee.id,
          grossPay: grossResult.grossPay,
          netPay,
          currency: company.currency,
          workingDays,
          lineItems: {
            create: grossResult.lineItems.map(li => ({
              type: li.label.toLowerCase().replace(/ /g, '_'),
              label: li.label,
              amount: li.amount,
              direction: li.direction,
            })),
          },
        },
      })

      await prisma.complianceContribution.createMany({
        data: contributions.lines.map(c => ({
          payrollEntryId: entry.id,
          contributionType: c.type,
          employeeShare: c.employeeShare,
          employerShare: c.employerShare,
          basis: c.basis,
        })),
      })

      await prisma.taxComputation.create({
        data: {
          payrollEntryId: entry.id,
          taxableIncome: tax.taxableIncome,
          taxWithheld: tax.taxWithheld,
          taxTableRef: tax.taxTableRef,
          breakdownJson: tax.breakdownJson,
        },
      })
    }

    await prisma.payrollRun.update({
      where: { id: payrollRunId },
      data: { status: 'PREVIEW' },
    })
  } catch (error) {
    await prisma.payrollRun.update({
      where: { id: payrollRunId },
      data: {
        status: 'FAILED',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      },
    })
    throw error
  }
}
