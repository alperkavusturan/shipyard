import express from 'express';
import { logger } from './observability/logger';
import { registry } from './observability/metrics';
import { requestTiming } from './observability/requestTiming';
import productsRouter from './routes/products';
import customersRouter from './routes/customers';
import { ordersRouter } from './routes/orders';
import reportsRouter from './routes/reports';
import { adminRouter } from './routes/admin';
import './jobs';
import { warehousesRouter } from './routes/warehouses';
import { promotionsRouter } from './routes/promotions';
import { priceListsRouter } from './routes/priceLists';
import { invoicesRouter } from './routes/invoices';

export function createApp() {
  const app = express();
  app.use(express.json());
  app.use(requestTiming);

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', uptime: process.uptime() });
  });
  app.get('/metrics', async (_req, res) => { res.set('Content-Type', registry.contentType); res.send(await registry.metrics()); });

  app.use('/products', productsRouter);
  app.use('/customers', customersRouter);
  app.use('/orders', ordersRouter);
  app.use('/reports', reportsRouter);
  app.use('/warehouses', warehousesRouter);
  app.use('/promotions', promotionsRouter);
  app.use('/price-lists', priceListsRouter);
  app.use('/invoices', invoicesRouter);
  app.use('/admin', adminRouter);

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const status = err.status || 500;
    if (status >= 500) logger.error('unhandled error', { error: err.message, stack: err.stack });
    res.status(status).json({ error: err.message });
  });

  return app;
}
