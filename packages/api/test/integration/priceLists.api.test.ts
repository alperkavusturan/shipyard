import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { resetAndSeed } from '../helpers';

const app = createApp();

describe('B2B price lists', () => {
  beforeEach(async () => {
    await resetAndSeed();
  });

  it('lists price lists', async () => {
    const res = await request(app).get('/price-lists');
    expect(res.status).toBe(200);
    expect(res.body.map((p: any) => p.id)).toEqual(['PL-JANSEN', 'PL-DEBOER']);
  });

  it('charges contract prices to B2B customers', async () => {
    const list = (await request(app).get('/price-lists/PL-JANSEN')).body;
    const res = await request(app)
      .post('/orders')
      .send({ customerId: 'cus_b2b_jansen', lines: [{ sku: 'SKU-00002', qty: 1 }] });
    expect(res.status).toBe(201);
    expect(res.body.lines[0].unitPrice).toBe(list.prices['SKU-00002']);
  });

  it('charges list prices for SKUs outside the contract', async () => {
    const product = (await request(app).get('/products/SKU-00015')).body;
    const res = await request(app)
      .post('/orders')
      .send({ customerId: 'cus_b2b_deboer', lines: [{ sku: 'SKU-00015', qty: 1 }] });
    expect(res.body.lines[0].unitPrice).toBe(product.price);
  });

  it('validates price updates', async () => {
    const res = await request(app).put('/price-lists/PL-JANSEN/prices').send({ prices: { 'SKU-00001': -1 } });
    expect(res.status).toBe(400);
  });

  it('updates contract prices', async () => {
    const res = await request(app).put('/price-lists/PL-DEBOER/prices').send({ prices: { 'SKU-00003': 1.23 } });
    expect(res.status).toBe(200);
    expect(res.body.prices['SKU-00003']).toBe(1.23);
  });
});
