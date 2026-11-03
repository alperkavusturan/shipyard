# Shipyard

Order fulfilment and inventory API for a (fictional) hardware wholesaler. It handles the product
catalogue, customers, orders, stock reservations and a handful of sales reports.

The service runs on Node.js + Express with TypeScript. Data lives in a small in-memory store
that simulates database round trips, so you can measure query patterns without running a
database.

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000 (seeds 200 products / 150 customers / 2000 orders)
npm test             # unit + integration tests (vitest + supertest)
```

| Script                  | What it does                                                        |
| ----------------------- | ------------------------------------------------------------------- |
| `npm run dev`           | Start with hot reload (tsx)                                          |
| `npm run build`         | Compile to `dist/`                                                    |
| `npm start`             | Run the compiled build                                               |
| `npm run typecheck`     | `tsc --noEmit` over src, tests, bench and scripts                    |
| `npm test`              | Run all tests once                                                   |
| `npm run test:coverage` | Tests + v8 coverage report in `coverage/`                            |
| `npm run bench`         | Vitest micro benchmarks (`bench/`)                                   |
| `npm run perf`          | Deterministic perf harness: time + store round trips per scenario    |
| `npm run load`          | In-process HTTP load test with p50/p95/p99 per endpoint              |

## Configuration

| Variable           | Default | Description                                   |
| ------------------ | ------- | --------------------------------------------- |
| `PORT`             | `3000`  | HTTP port                                     |
| `LOG_LEVEL`        | `info`  | `debug`, `info`, `warn`, `error`, `silent`    |
| `STORE_LATENCY_MS` | `0`     | Simulated latency per store round trip        |
| `SEED_ON_START`    | `true`  | Seed demo data on boot                        |
| `TAX_RATE`         | `0.21`  | VAT rate applied to discounted subtotal       |

## API

| Method | Path                            | Notes                                                     |
| ------ | ------------------------------- | --------------------------------------------------------- |
| GET    | `/health`                       | Liveness                                                  |
| GET    | `/metrics`                      | Prometheus metrics                                        |
| GET    | `/products`                     | `?category=`, `?q=` (search), `?limit=`                   |
| GET    | `/products/:sku`                |                                                           |
| POST   | `/products`                     | `{ sku, name, price, stock?, category? }`                 |
| PATCH  | `/products/:sku`                | `{ name?, price?, category? }`                            |
| GET    | `/customers`                    |                                                           |
| GET    | `/customers/:id`                |                                                           |
| POST   | `/customers`                    | `{ name, email, tier?, region? }`                         |
| GET    | `/orders`                       | `?customerId=&status=&page=&pageSize=` (newest first)     |
| GET    | `/orders/:id`                   |                                                           |
| GET    | `/orders/:id/invoice`           | Plain-text invoice                                        |
| POST   | `/orders`                       | `{ customerId, lines: [{ sku, qty }], coupon? }`          |
| POST   | `/orders/:id/cancel`            | Releases reserved stock                                   |
| POST   | `/orders/:id/ship`              | Sends a shipping notice                                   |
| GET    | `/reports/revenue-by-category`  |                                                           |
| GET    | `/reports/top-customers`        | `?limit=`                                                 |
| GET    | `/reports/daily-sales`          | `?days=&until=` (seed data spans Jun–Oct 2026)            |
| GET    | `/reports/never-ordered`        |                                                           |
| GET    | `/reports/low-stock`            | `?threshold=`                                             |
| GET    | `/reports/summary`              | `?until=`                                                 |
| GET    | `/reports/orders.csv`           | One row per order line                                    |
| POST   | `/admin/reset`                  | Wipe + reseed. `?products=&customers=&orders=&seed=`      |
| GET    | `/admin/stats`                  | Row counts and store round-trip counters                  |
| POST   | `/admin/latency`                | `{ ms }` change simulated store latency at runtime        |

## Pricing rules

These are the business rules agreed with sales (see `src/services/pricingService.ts`):

1. **Subtotal** is the sum of `price × qty` for every line.
2. **Tier discount**: gold customers get 5%, platinum customers 10% off the subtotal.
3. **Bulk discount**: 3% off any line with **10 or more** units.
4. **Coupons** (case-insensitive):
   - `WELCOME10` – 10% off the subtotal
   - `BLACKFRIDAY` – 25% off the subtotal (only valid during Black Friday week)
   - `FREESHIP` – waives the standard shipping fee
5. The **total discount is capped at 30%** of the subtotal.
6. **Shipping**: €4.95 when the discounted subtotal is below €50, free otherwise.
   Customers in region `EU-REMOTE` pay an extra €12.50 surcharge, always.
7. **VAT** (`TAX_RATE`, 21%) is charged on the discounted subtotal, not on shipping.
8. All amounts are rounded to cents.

## Observability

- `GET /metrics` exposes Prometheus metrics, all prefixed with `shipyard_`:
  `http_request_duration_seconds`, `http_requests_total`, `store_queries_total{table,op}`,
  `orders_created_total{tier}`, `inventory_reservation_failures_total`, `cache_entries{cache}`,
  `report_duration_seconds{report}` and the default Node.js process metrics.
- Logs are JSON lines on stdout/stderr.
- `docker compose up` starts the service with Prometheus (`:9090`) and a provisioned Grafana
  dashboard (`:3001`). Alert rules are in `ops/prometheus/alerts.yml`.

## Performance harness

`npm run perf` seeds a fixed data set (500 products / 400 customers / 3000 orders) and runs every
scenario once, printing wall-clock time and the number of store round trips. The round-trip
counts are deterministic and are the number to watch. Compare against the committed baseline:

```bash
npm run perf -- --baseline bench/perf-baseline.json
PERF_LATENCY_MS=1 npm run perf      # makes round trips visible in wall-clock time too
```

## Project layout

```
src/
  app.ts, server.ts, config.ts
  db/              in-memory store + deterministic seed data
  domain/          types, errors, money helpers
  repositories/    data access (product repo has a read-through cache)
  services/        pricing, inventory, orders, reports, search
  routes/          express routers
  observability/   logger, prometheus metrics, request timing middleware
  legacy/          code ported from the old shop monolith
  utils/           dates, csv, cache, misc helpers
tests/             vitest unit + supertest integration tests
bench/             vitest benchmarks and the perf baseline
scripts/           perf harness and load generator
ops/               prometheus + grafana config
docs/              architecture notes and runbook
```
