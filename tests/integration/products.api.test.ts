import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { resetAndSeed } from '../helpers';

const app = createApp();

describe('products API', () => {
  beforeEach(async () => {
    await resetAndSeed();
  });

  it('lists products', async () => {
    const res = await request(app).get('/products');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(20);
  });

  it('filters by category', async () => {
    const res = await request(app).get('/products?category=tools');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.every((p: any) => p.category === 'tools')).toBe(true);
  });

  it('returns a single product', async () => {
    const res = await request(app).get('/products/SKU-00001');
    expect(res.status).toBe(200);
    expect(res.body.sku).toBe('SKU-00001');
  });

  it('returns 404 for unknown products', async () => {
    const res = await request(app).get('/products/SKU-99999');
    expect(res.status).toBe(404);
  });

  it('searches products', async () => {
    const res = await request(app).get('/products?q=SKU-0000');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(9);
  });

  it('creates products', async () => {
    const res = await request(app).post('/products').send({ sku: 'NEW-1', name: 'Spirit level', price: 19.99, stock: 4 });
    expect(res.status).toBe(201);
    expect(res.body.category).toBe('uncategorized');
    const fetched = await request(app).get('/products/NEW-1');
    expect(fetched.body.name).toBe('Spirit level');
  });

  it('validates new products', async () => {
    const res = await request(app).post('/products').send({ sku: 'NEW-2', name: 'Broken', price: -1 });
    expect(res.status).toBe(400);
  });

  it('updates products', async () => {
    const res = await request(app).patch('/products/SKU-00002').send({ name: 'Renamed' });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Renamed');
  });
});
