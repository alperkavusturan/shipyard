import { Request, Response, NextFunction } from 'express';
import { httpDuration, httpRequests } from './metrics';
import { logger } from './logger';

export function requestTiming(req: Request, res: Response, next: NextFunction) {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const seconds = Number(process.hrtime.bigint() - start) / 1e9;
    const route = req.route ? req.route.path : req.path;
    const labels = { method: req.method, route, status: String(res.statusCode) };
    httpDuration.observe(labels, seconds);
    httpRequests.inc(labels);
    if (seconds > 1) {
      logger.warn('slow request', { path: req.originalUrl, seconds });
    }
  });
  next();
}
