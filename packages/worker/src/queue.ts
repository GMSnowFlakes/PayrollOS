// packages/worker/src/queue.ts
import { Queue, QueueEvents } from 'bullmq'
import IORedis from 'ioredis'
import { PAYROLL_QUEUE_NAME } from '@payrollos/core'

export const connection = new IORedis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
})

export const payrollQueue = new Queue(PAYROLL_QUEUE_NAME, { connection })

export const payrollQueueEvents = new QueueEvents(PAYROLL_QUEUE_NAME, { connection })
