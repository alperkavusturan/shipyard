import { describe, expect, it } from 'vitest';
import { daysAgo, formatTimestamp, parseTimestamp, toDayKey } from '../../src/utils/format';

describe('dates', () => {
  it('formats timestamps in UTC', () => {
    expect(formatTimestamp(new Date(Date.UTC(2026, 2, 7, 9, 5, 3)))).toBe('07-03-2026 09:05:03');
  });

  it('round-trips through parse', () => {
    const d = new Date(Date.UTC(2026, 10, 30, 23, 59, 59));
    expect(parseTimestamp(formatTimestamp(d)).getTime()).toBe(d.getTime());
  });

  it('builds day keys', () => {
    expect(toDayKey('15-08-2026 13:00:00')).toBe('2026-08-15');
  });

  it('subtracts days', () => {
    const from = new Date(Date.UTC(2026, 0, 3));
    expect(daysAgo(5, from).toISOString()).toBe('2025-12-29T00:00:00.000Z');
  });
});
