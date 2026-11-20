import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { erpClient, queue, worker } from '../../src/jobs';
import { resetAndSeed } from '../helpers';

const app = createApp();

describe('ERP sync', () => {
  beforeEach(async () => {
    await resetAndSeed();
  });

  afterEach(() => worker.stop());

  it('queues an ERP sync job for every new order', async () => {
    const order = (
      await request(app)
        .post('/orders')
        .send({ customerId: 'cus_1', lines: [{ sku: 'SKU-00001', qty: 1 }] })
    ).body;
    const jobs = queue.list();
    expect(jobs).toHaveLength(1);
    expect(jobs[0].type).toBe('erp.sync');
    expect(jobs[0].payload.orderId).toBe(order.id);
  });

  it('sends the order to the ERP', async () => {
    const order = (
      await request(app)
        .post('/orders')
        .send({ customerId: 'cus_2', lines: [{ sku: 'SKU-00002', qty: 2 }] })
    ).body;
    worker.start();
    await worker.drain();
    const synced = erpClient.ordersFor(order.id);
    expect(synced).toHaveLength(1);
    expect(synced[0].order.invoiceNumber).toBe(order.invoiceNumber);
  });

  it('reports job status', async () => {
    const res = await request(app).get('/admin/jobs');
    expect(res.status).toBe(200);
    expect(res.body.queued).toBe(0);
  });
});
