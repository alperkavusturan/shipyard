import { afterEach, describe, expect, it } from 'vitest';
import { JobQueue } from '../src/queue';
import { Worker } from '../src/worker';
import { erpSyncHandler, FakeErpClient } from '../src/erp';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('Worker', () => {
  let worker: Worker;

  afterEach(() => worker && worker.stop());

  it('runs registered handlers', async () => {
    const queue = new JobQueue();
    const seen: number[] = [];
    worker = new Worker(queue, { pollIntervalMs: 5 }).register('add', async (n) => {
      seen.push(n);
    });
    queue.enqueue('add', 1);
    queue.enqueue('add', 2);
    worker.start();
    await worker.drain();
    expect(seen.sort()).toEqual([1, 2]);
    expect(worker.processed).toBe(2);
  });

  it('retries failing jobs', async () => {
    const queue = new JobQueue({ baseBackoffMs: 1 });
    let calls = 0;
    worker = new Worker(queue, { pollIntervalMs: 2 }).register('flaky', async () => {
      calls++;
      if (calls < 3) throw new Error('not yet');
    });
    queue.enqueue('flaky', null);
    worker.start();
    await worker.drain();
    expect(calls).toBe(3);
    expect(worker.failed).toBe(2);
  });

  it('processes a job exactly once', async () => {
    const queue = new JobQueue({ leaseMs: 55 });
    let calls = 0;
    worker = new Worker(queue, { pollIntervalMs: 5 }).register('slow', async () => {
      calls++;
      await sleep(5 + Math.random() * 52);
    });
    queue.enqueue('slow', null);
    worker.start();
    await worker.drain();
    expect(calls).toBe(1);
  });

  it('syncs orders to the ERP', async () => {
    const queue = new JobQueue();
    const erp = new FakeErpClient();
    worker = new Worker(queue, { pollIntervalMs: 2 }).register('erp.sync', erpSyncHandler(erp));
    queue.enqueue('erp.sync', { orderId: 'ord_1', customerId: 'cus_1', total: 10, lines: [] });
    worker.start();
    await worker.drain();
    expect(erp.ordersFor('ord_1')).toHaveLength(1);
  });
});
