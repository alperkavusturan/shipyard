import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { resetAndSeed } from '../helpers';

const app = createApp();

async function shippedOrder(customerId: string, lines: { sku: string; qty: number }[]) {
  const order = (await request(app).post('/orders').send({ customerId, lines })).body;
  await request(app).post(`/orders/${order.id}/ship`);
  return order;
}

describe('returns', () => {
  beforeEach(async () => {
    await resetAndSeed();
  });

  it('refunds the returned units including VAT', async () => {
    const order = await shippedOrder('cus_b2b_jansen', [{ sku: 'SKU-00003', qty: 4 }]);
    const unitPrice = order.lines[0].unitPrice;
    const res = await request(app)
      .post(`/orders/${order.id}/returns`)
      .send({ lines: [{ sku: 'SKU-00003', qty: 1 }] });
    expect(res.status).toBe(201);
    expect(res.body.refundNet).toBeCloseTo(unitPrice, 2);
    expect(res.body.refundTotal).toBeCloseTo(unitPrice * 1.21, 2);
  });

  it('puts returned goods back in stock', async () => {
    const order = await shippedOrder('cus_1', [{ sku: 'SKU-00005', qty: 3 }]);
    const before = (await request(app).get('/products/SKU-00005')).body.stock;
    await request(app)
      .post(`/orders/${order.id}/returns`)
      .send({ lines: [{ sku: 'SKU-00005', qty: 2 }] });
    const after = (await request(app).get('/products/SKU-00005')).body.stock;
    expect(after).toBe(before + 2);
  });

  it('only accepts returns for shipped orders', async () => {
    const order = (
      await request(app)
        .post('/orders')
        .send({ customerId: 'cus_1', lines: [{ sku: 'SKU-00001', qty: 1 }] })
    ).body;
    const res = await request(app)
      .post(`/orders/${order.id}/returns`)
      .send({ lines: [{ sku: 'SKU-00001', qty: 1 }] });
    expect(res.status).toBe(400);
  });

  it('rejects returning more than was ordered', async () => {
    const order = await shippedOrder('cus_1', [{ sku: 'SKU-00001', qty: 1 }]);
    const res = await request(app)
      .post(`/orders/${order.id}/returns`)
      .send({ lines: [{ sku: 'SKU-00001', qty: 2 }] });
    expect(res.status).toBe(400);
  });

  it('lists returns of an order', async () => {
    const order = await shippedOrder('cus_1', [{ sku: 'SKU-00001', qty: 2 }]);
    await request(app)
      .post(`/orders/${order.id}/returns`)
      .send({ lines: [{ sku: 'SKU-00001', qty: 1 }] });
    const res = await request(app).get(`/orders/${order.id}/returns`);
    expect(res.body).toHaveLength(1);
  });
});
