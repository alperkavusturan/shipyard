import client from 'prom-client';

export const registry = new client.Registry();
registry.setDefaultLabels({ service: 'shipyard' });
client.collectDefaultMetrics({ register: registry, prefix: 'shipyard_' });

export const httpDuration = new client.Histogram({
  name: 'shipyard_http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route', 'status'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
  registers: [registry],
});

export const httpRequests = new client.Counter({
  name: 'shipyard_http_requests_total',
  help: 'Total HTTP requests',
  labelNames: ['method', 'route', 'status'],
  registers: [registry],
});

export const storeQueries = new client.Counter({
  name: 'shipyard_store_queries_total',
  help: 'Number of round trips to the data store',
  labelNames: ['table', 'op'],
  registers: [registry],
});

export const ordersCreated = new client.Counter({
  name: 'shipyard_orders_created_total',
  help: 'Orders created, by customer tier',
  labelNames: ['tier'],
  registers: [registry],
});

export const reservationFailures = new client.Counter({
  name: 'shipyard_inventory_reservation_failures_total',
  help: 'Stock reservations rejected because of insufficient stock',
  registers: [registry],
});

export const cacheSize = new client.Gauge({
  name: 'shipyard_cache_entries',
  help: 'Number of entries held in in-process caches',
  labelNames: ['cache'],
  registers: [registry],
});

export const reportDuration = new client.Histogram({
  name: 'shipyard_report_duration_seconds',
  help: 'Time spent generating reports',
  labelNames: ['report'],
  buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5, 10],
  registers: [registry],
});

export const jobsProcessed = new client.Counter({
  name: 'shipyard_jobs_processed_total',
  help: 'Background jobs completed successfully',
  labelNames: ['type'],
  registers: [registry],
});

export const jobsFailed = new client.Counter({
  name: 'shipyard_jobs_failed_total',
  help: 'Background job attempts that failed',
  labelNames: ['type'],
  registers: [registry],
});

// Account managers want to see order sizes per customer in Grafana.
export const orderValue = new client.Histogram({
  name: 'shipyard_order_value_eur',
  help: 'Order totals in EUR',
  labelNames: ['tier', 'customer'],
  buckets: [10, 25, 50, 100, 250, 500, 1000, 2500, 5000],
  registers: [registry],
});
