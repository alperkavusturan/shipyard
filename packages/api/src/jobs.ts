import { erpSyncHandler, ErpOrderPayload, FakeErpClient, JobQueue, Worker } from '@shipyard/worker';
import { Order } from '@shipyard/domain';
import { orderEvents } from './events';
import { logger } from './observability/logger';
import { jobsFailed, jobsProcessed } from './observability/metrics';

export const queue = new JobQueue({
  leaseMs: Number(process.env.JOB_LEASE_MS || 1000),
  baseBackoffMs: 500,
});

// TODO(jonas): swap for the real HTTP client once the ERP team gives us credentials
export const erpClient = new FakeErpClient({
  minLatencyMs: Number(process.env.ERP_MIN_LATENCY_MS || 200),
  maxLatencyMs: Number(process.env.ERP_MAX_LATENCY_MS || 1500),
  failureRate: Number(process.env.ERP_FAILURE_RATE || 0.02),
});

export const worker = new Worker(queue, {
  pollIntervalMs: 50,
  concurrency: 4,
  onSuccess: (job) => jobsProcessed.inc({ type: job.type }),
  onError: (job, err) => {
    jobsFailed.inc({ type: job.type });
    logger.warn('job failed', { jobId: job.id, type: job.type, attempts: job.attempts, error: err.message });
  },
});

worker.register('erp.sync', erpSyncHandler(erpClient));

export function toErpPayload(order: Order): ErpOrderPayload {
  return {
    orderId: order.id,
    customerId: order.customerId,
    invoiceNumber: order.invoiceNumber,
    total: order.total,
    lines: order.lines.map((l) => ({ sku: l.sku, qty: l.qty, unitPrice: l.unitPrice })),
  };
}

orderEvents.on('order.created', (order: Order) => {
  queue.enqueue('erp.sync', toErpPayload(order));
});
