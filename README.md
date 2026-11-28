# Shipyard

Order fulfilment and inventory platform for a (fictional) Dutch hardware wholesaler: product
catalogue, B2B and retail customers, multi-warehouse stock, orders, invoices, returns, promotions,
an ERP integration and finance reports.

TypeScript on Node.js, organised as an npm workspaces monorepo. Data lives in a small in-memory
store that simulates database round trips, so query patterns can be measured without a database.

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000, seeds demo data and starts the background worker
npm test             # all packages (vitest + supertest)
```

| Script                  | What it does                                                         |
| ----------------------- | -------------------------------------------------------------------- |
| `npm run dev`           | API + worker with hot reload (tsx)                                    |
| `npm run build`         | Compile to `dist/`                                                    |
| `npm start`             | Run the compiled build                                                |
| `npm run typecheck`     | `tsc --noEmit` over all packages, tests, bench and scripts            |
| `npm test`              | Run all tests once                                                    |
| `npm run test:coverage` | Tests + v8 coverage report in `coverage/`                             |
| `npm run bench`         | Vitest micro benchmarks (`bench/`)                                    |
| `npm run perf`          | Deterministic perf harness: time + store round trips per scenario     |
| `npm run load`          | In-process HTTP load test with p50/p95/p99 per endpoint               |

## Packages

| Package                  | Contents                                                                    |
| ------------------------ | --------------------------------------------------------------------------- |
| `@shipyard/domain`       | Types, money, dates, clock, pricing engine and promotions                    |
| `@shipyard/store`        | `InMemoryStore`, the database stand-in (counts every round trip)             |
| `@shipyard/notifications`| E-mail notifier ported from the old shop monolith                            |
| `@shipyard/worker`       | Job queue, worker and ERP client                                             |
| `@shipyard/api`          | Express app, repositories, services, routes, observability, seed data        |

## Configuration

| Variable             | Default | Description                                     |
| -------------------- | ------- | ----------------------------------------------- |
| `PORT`               | `3000`  | HTTP port                                        |
| `LOG_LEVEL`          | `info`  | `debug`, `info`, `warn`, `error`, `silent`       |
| `STORE_LATENCY_MS`   | `0`     | Simulated latency per store round trip           |
| `SEED_ON_START`      | `true`  | Seed demo data on boot                           |
| `TAX_RATE`           | `0.21`  | VAT rate                                         |
| `JOB_LEASE_MS`       | `1000`  | How long a leased job is invisible to others     |
| `ERP_MIN_LATENCY_MS` | `200`   | Fake ERP latency (lower bound)                   |
| `ERP_MAX_LATENCY_MS` | `1500`  | Fake ERP latency (upper bound)                   |
| `ERP_FAILURE_RATE`   | `0.02`  | Fraction of fake ERP calls that fail with a 503  |

## API

| Method | Path                               | Notes                                                    |
| ------ | ---------------------------------- | -------------------------------------------------------- |
| GET    | `/health`, `/metrics`              | Liveness, Prometheus metrics                              |
| GET    | `/products`                        | `?category=`, `?q=` (search), `?limit=`                   |
| GET    | `/products/:sku`                   | Includes total `stock` and `stockByWarehouse`             |
| POST   | `/products`                        | `{ sku, name, price, stock?, category? }`                 |
| PATCH  | `/products/:sku`                   | `{ name?, price?, category? }`                            |
| GET    | `/customers`, `/customers/:id`     |                                                          |
| POST   | `/customers`                       | `{ name, email, tier?, region? }`                         |
| GET    | `/orders`                          | `?customerId=&status=&page=&pageSize=`                    |
| GET    | `/orders/:id`, `/orders/:id/invoice` |                                                        |
| POST   | `/orders`                          | `{ customerId, lines: [{ sku, qty }], coupon? }`          |
| POST   | `/orders/:id/cancel`, `/orders/:id/ship` |                                                    |
| POST   | `/orders/:id/returns`              | `{ lines: [{ sku, qty }] }`                               |
| GET    | `/orders/:id/returns`              |                                                          |
| GET    | `/invoices`                        | `?year=`                                                  |
| GET    | `/invoices/:number`                |                                                          |
| GET    | `/warehouses`, `/warehouses/:id/stock` |                                                      |
| PUT    | `/warehouses/:id/stock/:sku`       | `{ qty }`                                                 |
| GET    | `/price-lists`, `/price-lists/:id` | B2B contract prices                                       |
| PUT    | `/price-lists/:id/prices`          | `{ prices: { sku: price } }`                              |
| GET    | `/promotions`                      | `?active=true`                                            |
| POST   | `/promotions`, DELETE `/promotions/:id` |                                                      |
| GET    | `/reports/revenue-by-category`     |                                                          |
| GET    | `/reports/top-customers`           | `?limit=`                                                 |
| GET    | `/reports/daily-sales`             | `?days=&until=`                                           |
| GET    | `/reports/business-daily`          | `?from=YYYY-MM-DD&to=YYYY-MM-DD`                          |
| GET    | `/reports/never-ordered`, `/reports/low-stock`, `/reports/summary`, `/reports/orders.csv` | |
| POST   | `/admin/reset`, `/admin/latency`   | Reseed, simulated store latency                           |
| GET    | `/admin/stats`, `/admin/jobs`      | Store counters, job queue state                           |

## Pricing rules

1. **Subtotal** is the sum of `unitPrice × qty`. B2B customers pay their contract price when their
   price list has one for the SKU, the catalogue price otherwise.
2. **Tier discount**: gold 5%, platinum 10% of the subtotal.
3. **Bulk discount**: 3% off any line with **10 or more** units.
4. **Coupons**: `WELCOME10` (10%), `BLACKFRIDAY` (25%, Black Friday week only), `FREESHIP`.
5. **Promotions** (see `/promotions`) stack on top of the above.
6. The **total discount is capped at 30%** of the subtotal.
7. **Shipping**: €4.95 below €50 (after discounts), free otherwise; `EU-REMOTE` pays €12.50 extra.
8. **VAT** (21%) is charged on the discounted subtotal, not on shipping.
9. All amounts are rounded to cents.

Finance-related rules (revenue, invoices, refunds, business days) live in
[docs/finance.md](docs/finance.md).

## Observability

`GET /metrics` exposes Prometheus metrics prefixed with `shipyard_`: HTTP latency and counts, store
round trips per table/op, orders by tier, order value, reservation failures, cache sizes, report
durations, job outcomes and default Node.js metrics. `docker compose up` starts the service with
Prometheus (`:9090`) and a provisioned Grafana dashboard (`:3001`); alert rules are in
`ops/prometheus/alerts.yml`.

## Performance

- `npm run perf` seeds a fixed data set and prints wall-clock time and store round trips per
  scenario. Round trips are deterministic. Compare with `npm run perf -- --baseline bench/perf-baseline.json`.
- `packages/api/test/perf/budgets.test.ts` fails the build when hot paths exceed their round-trip budget.

## Further reading

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/finance.md](docs/finance.md)
- [docs/RUNBOOK.md](docs/RUNBOOK.md)
