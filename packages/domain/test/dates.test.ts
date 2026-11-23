import { describe, expect, it } from 'vitest';
import { businessDayKey, dayRange, daysAgo, formatTimestamp, parseTimestamp, toDayKey } from '../src/dates';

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

  it('maps UTC timestamps to Amsterdam business days', () => {
    expect(businessDayKey('15-01-2026 22:59:59')).toBe('2026-01-15');
    expect(businessDayKey('15-01-2026 23:30:00')).toBe('2026-01-16');
    expect(businessDayKey('15-07-2026 22:30:00')).toBe('2026-07-15');
  });

  it('lists the days of a range', () => {
    expect(dayRange('2026-02-27', '2026-03-02')).toEqual(['2026-02-27', '2026-02-28', '2026-03-01', '2026-03-02']);
  });
});
