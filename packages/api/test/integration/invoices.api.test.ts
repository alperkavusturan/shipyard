import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { resetAndSeed } from '../helpers';

const app = createApp();

async function createOrder(sku: string) {
  return request(app)
    .post('/orders')
    .send({ customerId: 'cus_1', lines: [{ sku, qty: 1 }] });
}

describe('invoices', () => {
  beforeEach(async () => {
    await resetAndSeed();
  });

  it('issues an invoice for every new order', async () => {
    const order = (await createOrder('SKU-00001')).body;
    expect(order.invoiceNumber).toMatch(/^INV-2026-\d{6}$/);
    const invoice = await request(app).get(`/invoices/${order.invoiceNumber}`);
    expect(invoice.status).toBe(200);
    expect(invoice.body.orderId).toBe(order.id);
    expect(invoice.body.total).toBe(order.total);
  });

  it('numbers invoices sequentially', async () => {
    const a = (await createOrder('SKU-00001')).body.invoiceNumber;
    const b = (await createOrder('SKU-00002')).body.invoiceNumber;
    const seqA = Number(a.split('-')[2]);
    const seqB = Number(b.split('-')[2]);
    expect(seqB).toBe(seqA + 1);
  });

  it('lists invoices of a year in sequence order', async () => {
    const res = await request(app).get('/invoices?year=2026');
    const sequences = res.body.map((i: any) => i.sequence);
    expect(sequences).toEqual([...sequences].sort((x: number, y: number) => x - y));
  });

  it('returns 404 for unknown invoices', async () => {
    const res = await request(app).get('/invoices/INV-1999-000001');
    expect(res.status).toBe(404);
  });
});
