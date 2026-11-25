/**
 * Deterministic performance harness.
 *
 * Seeds the in-memory store with a fixed data set, runs each scenario once and records
 * wall-clock time plus the number of store round trips. Query counts are deterministic,
 * so they are the primary signal; timings are indicative only.
 *
 *   npm run perf                                  # print table + write perf-results.json
 *   npm run perf -- --baseline bench/perf-baseline.json   # compare against a baseline
 *   PERF_LATENCY_MS=1 npm run perf                # simulate 1ms per store round trip
 */
import './quiet';
import { readFileSync, writeFileSync } from 'fs';
import { performance } from 'perf_hooks';
import { db } from '../packages/api/src/db';
import { seed } from '../packages/api/src/db/seed';
import { productRepo } from '../packages/api/src/repositories/productRepo';
import * as reports from '../packages/api/src/services/reportService';
import { orderService } from '../packages/api/src/services/orderService';
import { fixedClock } from '@shipyard/domain';
import { searchProducts } from '../packages/api/src/services/searchService';

interface Result {
  name: string;
  ms: number;
  queries: number;
}

const SIZES = {
  products: Number(process.env.PERF_PRODUCTS || 500),
  customers: Number(process.env.PERF_CUSTOMERS || 400),
  orders: Number(process.env.PERF_ORDERS || 3000),
};
const LATENCY_MS = Number(process.env.PERF_LATENCY_MS || 0);
const UNTIL = new Date(Date.UTC(2026, 9, 1, 23, 59, 59));

async function measure(name: string, fn: () => Promise<unknown>): Promise<Result> {
  productRepo.clearCache();
  db.resetStats();
  const start = performance.now();
  await fn();
  const ms = Math.round((performance.now() - start) * 100) / 100;
  return { name, ms, queries: db.stats.queries };
}

async function main() {
  db.reset();
  productRepo.clearCache();
  await seed(db, SIZES);
  db.configure({ latencyMs: LATENCY_MS });
  orderService.clock = fixedClock('2026-11-20T12:00:00.000Z');

  const results: Result[] = [];
  results.push(await measure('reports.revenueByCategory', () => reports.revenueByCategory()));
  results.push(await measure('reports.topCustomers', () => reports.topCustomers(10)));
  results.push(await measure('reports.dailySales', () => reports.dailySales(30, UNTIL)));
  results.push(await measure('reports.productsNeverOrdered', () => reports.productsNeverOrdered()));
  results.push(await measure('reports.salesSummary', () => reports.salesSummary(UNTIL)));
  results.push(await measure('orders.list', () => orderService.listOrders({ page: 1, pageSize: 50 })));
  results.push(await measure('search.products', () => searchProducts('tape')));
  results.push(
    await measure('orders.create x50', async () => {
      for (let i = 0; i < 50; i++) {
        await orderService.createOrder({
          customerId: `cus_${(i % SIZES.customers) + 1}`,
          lines: [
            { sku: 'SKU-00001', qty: 1 },
            { sku: `SKU-${String((i % SIZES.products) + 1).padStart(5, '0')}`, qty: 1 },
          ],
        });
      }
    }),
  );

  results.push(
    await measure('orders.create b2b x20', async () => {
      for (let i = 0; i < 20; i++) {
        await orderService.createOrder({
          customerId: i % 2 ? 'cus_b2b_jansen' : 'cus_b2b_deboer',
          lines: [
            { sku: 'SKU-00001', qty: 1 },
            { sku: 'SKU-00002', qty: 1 },
            { sku: 'SKU-00003', qty: 1 },
          ],
        });
      }
    }),
  );
  results.push(await measure('reports.businessDaily', () => reports.businessDailySales('2026-09-01', '2026-09-30')));

  const baselineIdx = process.argv.indexOf('--baseline');
  const baseline: Result[] | undefined =
    baselineIdx > -1 ? JSON.parse(readFileSync(process.argv[baselineIdx + 1], 'utf8')).results : undefined;

  console.log(`\nshipyard perf report  (products=${SIZES.products} customers=${SIZES.customers} orders=${SIZES.orders} latency=${LATENCY_MS}ms)\n`);
  const rows = results.map((r) => {
    const base = baseline?.find((b) => b.name === r.name);
    return {
      scenario: r.name,
      ms: r.ms,
      queries: r.queries,
      ...(base ? { 'Δ queries': r.queries - base.queries, 'Δ ms %': `${Math.round(((r.ms - base.ms) / base.ms) * 100)}%` } : {}),
    };
  });
  console.table(rows);

  writeFileSync(
    'perf-results.json',
    JSON.stringify({ generatedAt: new Date().toISOString(), sizes: SIZES, latencyMs: LATENCY_MS, results }, null, 2),
  );
  console.log('wrote perf-results.json');
}

main().then(
  () => setTimeout(() => process.exit(0), 50),
  (err) => {
    console.error(err);
    process.exit(1);
  },
);
