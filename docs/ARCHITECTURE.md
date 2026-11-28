# Architecture

```
                         ┌────────────────────────── @shipyard/api ───────────────────────────┐
HTTP ──► routes/* ──► services/* ──► repositories/* ──► db (InMemoryStore from @shipyard/store)
                         │    │
                         │    └─► events.ts (order.created / order.cancelled)
                         │              │
                         │              └─► jobs.ts ──► JobQueue ──► Worker ──► ErpClient
                         │                                  (@shipyard/worker)
                         └─► @shipyard/domain (pricing engine, promotions, money, dates, clock)
                         └─► @shipyard/notifications (legacy e-mail notifier)
```

The API process also runs the background worker (`server.ts` starts both).

## Layering rules

1. **Routes** translate HTTP to service calls. No business rules.
2. **Services** hold business logic.
3. **Repositories** are the only code that talks to the store.
4. **`@shipyard/domain`** is pure: no I/O, no globals, time comes in through a `Clock`.
5. Every store call is one round trip; treat it as if it crossed the network.

## Data model

| Table          | Key                         | Notes                                                    |
| -------------- | --------------------------- | -------------------------------------------------------- |
| `products`     | SKU                         | Catalogue price in EUR                                   |
| `warehouses`   | `WH-AMS`, `WH-RTM`, ...     | Each has a region (`NL`, `BE`, `DE`)                      |
| `stock_levels` | `<warehouseId>:<sku>`       | Quantity on hand per warehouse                           |
| `customers`    | `cus_<n>`, `cus_b2b_<name>` | Tier, region, optional `priceListId`                      |
| `price_lists`  | `PL-<NAME>`                 | Contract prices per SKU                                  |
| `promotions`   | `PROMO-<NAME>`              | Time-boxed promotions                                    |
| `orders`       | `ord_<random>`              | Lines, shipments, price breakdown, invoice number        |
| `invoices`     | `inv_<random>`              | `INV-<year>-<seq>` numbers                               |
| `returns`      | `rma_<random>`              | Returned lines and refund amounts                        |

Timestamps are strings in the legacy `DD-MM-YYYY HH:mm:ss` format (UTC).

## Order creation

1. Validate input, load the customer.
2. Resolve products and unit prices (`priceResolver.ts`, contract prices for B2B).
3. Price the order (`@shipyard/domain` engine + active promotions).
4. Allocate stock per warehouse: customer's region first, then most stock; lines may be split.
5. Issue the invoice, store the order, emit `order.created`.
6. A subscriber enqueues an `erp.sync` job; the worker sends the order to the ERP.
7. The confirmation e-mail goes out through the legacy notifier.

## Background jobs

`JobQueue` is an in-memory queue with leases (visibility timeouts) and exponential backoff. The
worker polls it, runs handlers with bounded concurrency and completes or fails each job.

## Caching

- `productRepo.getBySku`: 5 minute read-through cache.
- `priceListRepo.getContractPrice`: 10 minute cache.

## Testing

- `packages/*/test` per package; `packages/api/test/helpers.ts#resetAndSeed` resets the store,
  caches, job queue and fake ERP, and pins the order clock to 2026-11-20 12:00 UTC.
- `packages/api/test/perf/budgets.test.ts` guards store round trips on hot paths.
