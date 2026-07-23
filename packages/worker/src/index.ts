// packages/worker/src/index.ts
export { payrollQueue, payrollQueueEvents, connection } from './queue.js'

import { Worker } from 'bullmq'
import { connection } from './queue.js'
import { processPayrollRun } from './processor.js'
import { PAYROLL_QUEUE_NAME } from '@payrollos/core'

const worker = new Worker(PAYROLL_QUEUE_NAME, processPayrollRun, {
  connection,
  concurrency: 5,
})

worker.on('completed', job => {
  console.log(`Payroll run ${job.data.payrollRunId} completed`)
})

worker.on('failed', (job, err) => {
  console.error(`Payroll run ${job?.data.payrollRunId} failed:`, err.message)
})

console.log('PayrollOS Worker started')
