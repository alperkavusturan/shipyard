import { bench, describe } from 'vitest';
import { db } from '../packages/api/src/db';
import { seed } from '../packages/api/src/db/seed';
import { productRepo } from '../packages/api/src/repositories/productRepo';
import * as reports from '../packages/api/src/services/reportService';
import { orderService } from '../packages/api/src/services/orderService';
import { searchProducts } from '../packages/api/src/services/searchService';

// NOTE: vitest bench does not run beforeAll hooks reliably, so seed lazily and await in each bench.
const UNTIL = new Date(Date.UTC(2026, 9, 1, 23, 59, 59));
db.reset();
productRepo.clearCache();
const ready = seed(db, { products: 300, customers: 200, orders: 2000 });

describe('reports', () => {
  bench('revenueByCategory', async () => {
    await ready;
    await reports.revenueByCategory();
  });

  bench('topCustomers', async () => {
    await ready;
    await reports.topCustomers(10);
  });

  bench('dailySales(30)', async () => {
    await ready;
    await reports.dailySales(30, UNTIL);
  });

  bench('productsNeverOrdered', async () => {
    await ready;
    await reports.productsNeverOrdered();
  });
});

describe('orders & search', () => {
  bench('listOrders page 1', async () => {
    await ready;
    await orderService.listOrders({ page: 1, pageSize: 20 });
  });

  bench('searchProducts', async () => {
    await ready;
    await searchProducts('hammer');
  });
});
