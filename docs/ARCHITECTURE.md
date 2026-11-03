# Architecture

```
HTTP ──► routes/*  ──► services/*  ──► repositories/*  ──► db/store (InMemoryStore)
              │              │
              │              └──► legacy/notifier (e-mail outbox)
              └──► observability/requestTiming ──► metrics registry ──► GET /metrics
```

## Layering rules

1. **Routes** translate HTTP to service calls. They should not contain business rules.
2. **Services** hold business logic (pricing, stock, order lifecycle, reports).
3. **Repositories** are the only layer that talks to the store.
4. **The store** is a stand-in for a real database. Each call is one "round trip" and is
   counted in `db.stats` and in `shipyard_store_queries_total`. Treat it as if every call
   crossed the network.

## Data model

- `products` keyed by SKU (`SKU-00001` …). `price` is in EUR.
- `customers` keyed by `cus_<n>`. Tiers: `standard`, `gold`, `platinum`.
- `orders` keyed by `ord_<random>` (seeded orders use `ord_seed_<n>`). Each order holds a copy
  of the line prices at the time of purchase plus the full price breakdown.
- Timestamps are stored as strings in the legacy `DD-MM-YYYY HH:mm:ss` format (UTC) because
  the finance export depends on it.

## Caching

`productRepo.getBySku` is a read-through cache (5 minute TTL) in front of the store.
Stock updates go through `productRepo.updateStock`, which invalidates the entry.

## Order lifecycle

```
pending ──ship──► shipped
   │
   └──cancel──► cancelled   (stock is released)
```

Creating an order validates input, prices it, reserves stock for every line, stores the
order and sends a confirmation through the legacy notifier (fire-and-forget).

## Testing

- `tests/unit` – pure functions and services against a freshly seeded store.
- `tests/integration` – HTTP tests through `createApp()` using supertest.
- `tests/helpers.ts#resetAndSeed` resets the global store and the product cache.
  Every test file runs in its own worker, so state does not leak between files.
