import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

export interface Span {
  traceId: string;
  name: string;
  start: number;
  end?: number;
  attributes: Record<string, string>;
}

const spans: Span[] = [];

export function startSpan(name: string, attributes: Record<string, string> = {}): Span {
  const span = { traceId: randomUUID(), name, start: Date.now(), attributes };
  spans.push(span);
  return span;
}

export function endSpan(span: Span) {
  span.end = Date.now();
}

export function tracing(req: Request, res: Response, next: NextFunction) {
  const span = startSpan(`${req.method} ${req.path}`, { url: req.originalUrl });
  res.setHeader('x-trace-id', span.traceId);
  res.on('finish', () => endSpan(span));
  next();
}

export function getSpans(): Span[] {
  return spans;
}
