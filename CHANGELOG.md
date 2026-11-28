# Changelog

## 1.0.0 – 2026-11-28

- Monorepo: `@shipyard/domain`, `store`, `notifications`, `worker`, `api`
- Multi-warehouse stock with split shipments
- Promotions engine and B2B contract price lists
- Invoices with yearly numbering
- Background worker and ERP synchronisation
- Returns and refunds
- Business-day sales report for finance
- Order value metrics per customer
- Store round-trip budgets in the test suite

## 0.2.0 – 2026-11-12

- Perf harness (`npm run perf`), vitest benchmarks and HTTP load generator
- GitHub Actions CI
- Docker compose stack with Prometheus and Grafana
- Admin endpoints for reset, stats and simulated latency
- Architecture notes and runbook

## 0.1.0 – 2026-09-25

- Products, customers and orders API
- Tiered pricing, coupons, bulk discount and shipping rules
- Stock reservations
- Reports: revenue by category, top customers, daily sales, never ordered, CSV export
- Product lookup cache
- Prometheus metrics and request timing
