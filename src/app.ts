import express from 'express';
import { logger } from './observability/logger';

export function createApp() {
  const app = express();
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', uptime: process.uptime() });
  });


  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const status = err.status || 500;
    if (status >= 500) logger.error('unhandled error', { error: err.message, stack: err.stack });
    res.status(status).json({ error: err.message });
  });

  return app;
}
