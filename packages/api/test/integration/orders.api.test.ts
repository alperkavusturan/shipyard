import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { resetAndSeed } from '../helpers';
import { notifier } from '@shipyard/notifications';

const app = createApp();

async function stockOf(sku: string): Promise<number> {
  const res = await request(app).get(`/products/${sku}`);
  return res.body.stock;
}

describe('orders API', () => {
  beforeEach(async () => {
    await resetAndSeed();
    notifier.clearOutbox();
  });

  it('creates an order and reserves stock', async () => {
    const before = await stockOf('SKU-00001');
    const res = await request(app)
      .post('/orders')
      .send({ customerId: 'cus_1', lines: [{ sku: 'SKU-00001', qty: 2 }] });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe('pending');
    expect(res.body.total).toBeGreaterThan(0);
    expect(res.body.lines[0].qty).toBe(2);
    expect(await stockOf('SKU-00001')).toBe(before - 2);
  });

  it('sends a confirmation message', async () => {
    await request(app)
      .post('/orders')
      .send({ customerId: 'cus_2', lines: [{ sku: 'SKU-00003', qty: 1 }] });
    await new Promise((r) => setTimeout(r, 30));
    expect(notifier.getOutbox()).toHaveLength(1);
    expect(notifier.getOutbox()[0].subject).toMatch(/^Your order ord_/);
  });

  it('rejects orders without lines', async () => {
    const res = await request(app).post('/orders').send({ customerId: 'cus_1', lines: [] });
    expect(res.status).toBe(400);
  });

  it('rejects non-positive quantities', async () => {
    const res = await request(app)
      .post('/orders')
      .send({ customerId: 'cus_1', lines: [{ sku: 'SKU-00001', qty: 0 }] });
    expect(res.status).toBe(400);
  });

  it('returns 404 for unknown customers', async () => {
    const res = await request(app)
      .post('/orders')
      .send({ customerId: 'cus_404', lines: [{ sku: 'SKU-00001', qty: 1 }] });
    expect(res.status).toBe(404);
  });

  it('returns 409 when stock is insufficient', async () => {
    const stock = await stockOf('SKU-00004');
    const res = await request(app)
      .post('/orders')
      .send({ customerId: 'cus_1', lines: [{ sku: 'SKU-00004', qty: stock + 1 }] });
    expect(res.status).toBe(409);
  });

  it('cancels an order and releases stock', async () => {
    const before = await stockOf('SKU-00005');
    const created = await request(app)
      .post('/orders')
      .send({ customerId: 'cus_1', lines: [{ sku: 'SKU-00005', qty: 4 }] });
    const res = await request(app).post(`/orders/${created.body.id}/cancel`);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('cancelled');
    expect(await stockOf('SKU-00005')).toBe(before);
  });

  it('ships an order and refuses to cancel it afterwards', async () => {
    const created = await request(app)
      .post('/orders')
      .send({ customerId: 'cus_3', lines: [{ sku: 'SKU-00006', qty: 1 }] });
    const shipped = await request(app).post(`/orders/${created.body.id}/ship`);
    expect(shipped.body.status).toBe('shipped');
    const cancel = await request(app).post(`/orders/${created.body.id}/cancel`);
    expect(cancel.status).toBe(400);
  });

  it('paginates the order list', async () => {
    const res = await request(app).get('/orders?page=2&pageSize=10');
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(10);
    expect(res.body.total).toBe(30);
    expect(res.body.page).toBe(2);
  });

  it('filters the order list by customer', async () => {
    const res = await request(app).get('/orders?customerId=cus_1&pageSize=100');
    expect(res.body.items.every((o: any) => o.customerId === 'cus_1')).toBe(true);
  });
});

describe('orders API promotions', () => {
  beforeEach(async () => {
    await resetAndSeed();
  });

  it('applies active promotions to new orders', async () => {
    // SKU-00006 is in the paint category
    const res = await request(app)
      .post('/orders')
      .send({ customerId: 'cus_1', lines: [{ sku: 'SKU-00006', qty: 2 }] });
    expect(res.status).toBe(201);
    expect(res.body.promotions.map((p: any) => p.promotionId)).toContain('PROMO-PAINT10');
  });

  it('lists active promotions', async () => {
    const res = await request(app).get('/promotions');
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(4);
  });
});

describe('orders API currencies', () => {
  beforeEach(async () => {
    await resetAndSeed();
  });

  it('prices orders of UK customers in GBP', async () => {
    const res = await request(app)
      .post('/orders')
      .send({ customerId: 'cus_uk_1', lines: [{ sku: 'SKU-00001', qty: 2 }] });
    expect(res.status).toBe(201);
    expect(res.body.currency).toBe('GBP');
  });
});
