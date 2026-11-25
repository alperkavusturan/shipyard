import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../src/db';
import { productRepo } from '../../src/repositories/productRepo';
import { priceListRepo } from '../../src/repositories/priceListRepo';
import { orderService } from '../../src/services/orderService';
import * as reports from '../../src/services/reportService';
import { resetAndSeed } from '../helpers';

/**
 * Store round-trip budgets for hot paths. The in-memory store has no latency, so these
 * counts are what will hurt once we talk to a real database. Budgets are generous on
 * purpose (about 2x what we measured when adding them); tighten them when you improve a path.
 */
async function queriesFor(fn: () => Promise<unknown>): Promise<number> {
  productRepo.clearCache();
  priceListRepo.clearCache();
  db.resetStats();
  await fn();
  return db.stats.queries;
}

const threeLines = [
  { sku: 'SKU-00001', qty: 1 },
  { sku: 'SKU-00002', qty: 1 },
  { sku: 'SKU-00003', qty: 1 },
];

describe('store round-trip budgets', () => {
  beforeEach(async () => {
    await resetAndSeed();
  });

  it('creating a 3-line order', async () => {
    const queries = await queriesFor(() => orderService.createOrder({ customerId: 'cus_1', lines: threeLines }));
    expect(queries).toBeLessThanOrEqual(BUDGET.createOrder);
  });

  it('creating a 3-line B2B order', async () => {
    const queries = await queriesFor(() => orderService.createOrder({ customerId: 'cus_b2b_jansen', lines: threeLines }));
    expect(queries).toBeLessThanOrEqual(BUDGET.createB2bOrder);
  });

  it('revenue by category', async () => {
    const queries = await queriesFor(() => reports.revenueByCategory());
    expect(queries).toBeLessThanOrEqual(BUDGET.revenueByCategory);
  });

  it('business daily sales', async () => {
    const queries = await queriesFor(() => reports.businessDailySales('2026-09-01', '2026-09-30'));
    expect(queries).toBeLessThanOrEqual(BUDGET.businessDaily);
  });
});

const BUDGET = {
  createOrder: 40,
  createB2bOrder: 45,
  revenueByCategory: 120,
  businessDaily: 2,
};
