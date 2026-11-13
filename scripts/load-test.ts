/**
 * Dependency-free HTTP load generator.
 *
 * Boots the app in-process on a random port, seeds it, hammers a weighted mix of endpoints
 * with N concurrent workers for D seconds and prints latency percentiles per endpoint.
 * Afterwards it scrapes /metrics so you can see what the service itself recorded.
 *
 *   npm run load
 *   LOAD_DURATION_S=30 LOAD_CONCURRENCY=50 STORE_LATENCY_MS=1 npm run load
 *   LOAD_TARGET=http://localhost:3000 npm run load     # hit an already running instance
 */
import './quiet';
import { AddressInfo } from 'net';
import { writeFileSync } from 'fs';
import { performance } from 'perf_hooks';
import { createApp } from '../packages/api/src/app';
import { db } from '../packages/api/src/db';
import { seed } from '../packages/api/src/db/seed';

const DURATION_S = Number(process.env.LOAD_DURATION_S || 10);
const CONCURRENCY = Number(process.env.LOAD_CONCURRENCY || 20);

type Scenario = { name: string; weight: number; run: (base: string, i: number) => Promise<Response> };

const sku = (i: number) => `SKU-${String((i % 200) + 1).padStart(5, '0')}`;

const SCENARIOS: Scenario[] = [
  { name: 'GET /products', weight: 20, run: (b) => fetch(`${b}/products`) },
  { name: 'GET /products/:sku', weight: 30, run: (b, i) => fetch(`${b}/products/${sku(i)}`) },
  { name: 'GET /products?q=', weight: 10, run: (b) => fetch(`${b}/products?q=tape`) },
  { name: 'GET /orders', weight: 15, run: (b, i) => fetch(`${b}/orders?page=${(i % 5) + 1}`) },
  {
    name: 'POST /orders',
    weight: 15,
    run: (b, i) =>
      fetch(`${b}/orders`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ customerId: `cus_${(i % 150) + 1}`, lines: [{ sku: sku(i), qty: 1 }] }),
      }),
  },
  { name: 'GET /reports/top-customers', weight: 5, run: (b) => fetch(`${b}/reports/top-customers`) },
  { name: 'GET /reports/revenue-by-category', weight: 5, run: (b) => fetch(`${b}/reports/revenue-by-category`) },
];

const totalWeight = SCENARIOS.reduce((s, x) => s + x.weight, 0);
function pickScenario(r: number): Scenario {
  let acc = 0;
  for (const s of SCENARIOS) {
    acc += s.weight;
    if (r * totalWeight < acc) return s;
  }
  return SCENARIOS[SCENARIOS.length - 1];
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return Math.round(sorted[idx] * 100) / 100;
}

async function main() {
  let base = process.env.LOAD_TARGET;
  let server: any;
  if (!base) {
    await seed(db, { products: 200, customers: 150, orders: 2000 });
    db.resetStats();
    server = createApp().listen(0);
    await new Promise((r) => server.once('listening', r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  }

  const samples: Record<string, number[]> = {};
  const statuses: Record<string, Record<string, number>> = {};
  const deadline = Date.now() + DURATION_S * 1000;
  let counter = 0;

  console.log(`load test: ${CONCURRENCY} workers for ${DURATION_S}s against ${base}`);

  async function worker(seedValue: number) {
    let x = seedValue;
    while (Date.now() < deadline) {
      x = (x * 1103515245 + 12345) % 2147483648;
      const scenario = pickScenario(x / 2147483648);
      const i = counter++;
      const start = performance.now();
      let status = 'error';
      try {
        const res = await scenario.run(base, i);
        await res.arrayBuffer();
        status = String(res.status);
      } catch {
        // network error
      }
      const ms = performance.now() - start;
      (samples[scenario.name] ||= []).push(ms);
      const s = (statuses[scenario.name] ||= {});
      s[status] = (s[status] || 0) + 1;
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, (_, i) => worker(i + 1)));

  const rows = Object.keys(samples).map((name) => {
    const sorted = samples[name].slice().sort((a, b) => a - b);
    return {
      endpoint: name,
      requests: sorted.length,
      rps: Math.round((sorted.length / DURATION_S) * 10) / 10,
      p50: percentile(sorted, 50),
      p95: percentile(sorted, 95),
      p99: percentile(sorted, 99),
      max: percentile(sorted, 100),
      statuses: JSON.stringify(statuses[name]),
    };
  });
  console.table(rows);

  const metricsText = await (await fetch(`${base}/metrics`)).text();
  const interesting = metricsText
    .split('\n')
    .filter((l) => /^shipyard_(store_queries_total|orders_created_total|inventory_reservation_failures_total|cache_entries)/.test(l));
  console.log('\nselected service metrics:\n' + interesting.join('\n'));

  writeFileSync('load-results.json', JSON.stringify({ durationS: DURATION_S, concurrency: CONCURRENCY, rows }, null, 2));
  console.log('\nwrote load-results.json');

  if (server) server.close();
  setTimeout(() => process.exit(0), 50);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
