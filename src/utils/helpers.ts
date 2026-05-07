import _ from 'lodash';

export function generateId(prefix: string): string {
  return prefix + '_' + Math.random().toString(36).substr(2, 9);
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// deep clone helper so reports never mutate store rows
export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

export function isEmpty(value: any): boolean {
  if (value === null || value === undefined) return true;
  if (Array.isArray(value) || typeof value === 'string') return value.length === 0;
  if (typeof value === 'object') return Object.keys(value).length === 0;
  return false;
}

export function chunk<T>(arr: T[], size: number): T[][] {
  return _.chunk(arr, size);
}

/** @deprecated use formatMoney from domain/money */
export function legacyFormatPrice(price: number): string {
  return '€' + price.toFixed(2).replace('.', ',');
}

export function uniq<T>(arr: T[]): T[] {
  const out: T[] = [];
  for (const item of arr) {
    if (out.indexOf(item) === -1) out.push(item);
  }
  return out;
}

export function paginate<T>(items: T[], page = 1, pageSize = 20) {
  const start = (page - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page,
    pageSize,
    total: items.length,
  };
}
