import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { db } from '../../src/db';
import { resetAndSeed } from '../helpers';

const app = createApp();

describe('reports API', () => {
  beforeEach(async () => {
    await resetAndSeed();
  });

  it('revenue by category adds up all non-cancelled order lines', async () => {
    const orders: any[] = await db.findAll('orders');
    const products: any[] = await db.findAll('products');
    const categoryOf = new Map(products.map((p) => [p.sku, p.category]));
    const expected: Record<string, number> = {};
    for (const o of orders) {
      if (o.status === 'cancelled') continue;
      for (const l of o.lines) {
        const c = categoryOf.get(l.sku);
        expected[c] = (expected[c] || 0) + l.unitPrice * l.qty;
      }
    }
    const res = await request(app).get('/reports/revenue-by-category');
    expect(res.status).toBe(200);
    for (const c of Object.keys(expected)) expect(res.body[c]).toBeCloseTo(expected[c], 2);
  });

  it('ranks top customers by spend', async () => {
    const res = await request(app).get('/reports/top-customers?limit=3');
    expect(res.body).toHaveLength(3);
    expect(res.body[0].spent).toBeGreaterThanOrEqual(res.body[1].spent);
  });

  it('returns one row per business day', async () => {
    const res = await request(app).get('/reports/business-daily?from=2026-09-01&to=2026-09-30');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(30);
    expect(res.body[0].day).toBe('2026-09-01');
    const total = res.body.reduce((sum: number, d: any) => sum + d.orders, 0);
    expect(total).toBeGreaterThan(0);
  });

  it('validates the business-day range', async () => {
    const res = await request(app).get('/reports/business-daily?from=yesterday&to=today');
    expect(res.status).toBe(400);
  });
});
