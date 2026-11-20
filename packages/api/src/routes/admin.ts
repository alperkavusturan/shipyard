import { Router } from 'express';
import { db } from '../db';
import { seed } from '../db/seed';
import { productRepo } from '../repositories/productRepo';
import { erpClient, queue, worker } from '../jobs';

// TODO: put this behind auth before we expose the service outside the VPN
export const adminRouter = Router();

adminRouter.post('/reset', async (req, res) => {
  db.reset();
  productRepo.clearCache();
  const counts = await seed(db, {
    products: Number(req.query.products) || 200,
    customers: Number(req.query.customers) || 150,
    orders: Number(req.query.orders) || 2000,
    seed: Number(req.query.seed) || 42,
  });
  db.resetStats();
  res.json({ ok: true, counts });
});

adminRouter.get('/stats', (req, res) => {
  res.json({
    tables: { products: db.count('products'), customers: db.count('customers'), orders: db.count('orders') },
    queries: db.stats,
  });
});

adminRouter.post('/latency', (req, res) => {
  const ms = Number(req.body && req.body.ms);
  db.configure({ latencyMs: ms });
  res.json({ ok: true, latencyMs: ms });
});

adminRouter.get('/jobs', (req, res) => {
  res.json({
    running: worker.running,
    processed: worker.processed,
    failed: worker.failed,
    queued: queue.size(),
    jobs: queue.list().map((j) => ({ id: j.id, type: j.type, attempts: j.attempts, lastError: j.lastError })),
    erpOrders: erpClient.received.length,
  });
});
