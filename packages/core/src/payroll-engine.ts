// packages/core/src/payroll-engine.ts
// Full implementation is in packages/worker
// This module exports types used by the API layer

export interface PayrollJobPayload {
  payrollRunId: string
  companyId: string
  payrollPeriodId: string
  initiatedBy: string
}

export const PAYROLL_QUEUE_NAME = 'payroll-runs'
