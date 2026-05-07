import moment from 'moment';

// Format used by the legacy order export, kept so the finance team's Excel macros keep working.
export const TIMESTAMP_FORMAT = 'DD-MM-YYYY HH:mm:ss';

export function formatTimestamp(date: Date): string {
  return moment.utc(date).format(TIMESTAMP_FORMAT);
}

export function parseTimestamp(value: string): Date {
  return moment.utc(value, TIMESTAMP_FORMAT).toDate();
}

export function toDayKey(value: string): string {
  return moment.utc(value, TIMESTAMP_FORMAT).format('YYYY-MM-DD');
}

export function dayKeyOf(date: Date): string {
  return moment.utc(date).format('YYYY-MM-DD');
}

export function daysAgo(days: number, from: Date = new Date()): Date {
  return moment.utc(from).subtract(days, 'days').toDate();
}

export function isOlderThan(value: string, days: number): boolean {
  return moment.utc(value, TIMESTAMP_FORMAT).isBefore(moment.utc().subtract(days, 'days'));
}
