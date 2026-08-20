import { describe, expect, it } from 'vitest';
import { endSpan, getSpans, startSpan } from '../../src/observability/tracing';

describe('tracing', () => {
  it('records spans', () => {
    const span = startSpan('test');
    endSpan(span);
    expect(getSpans()).toContain(span);
    expect(span.end).toBeGreaterThanOrEqual(span.start);
  });
});
