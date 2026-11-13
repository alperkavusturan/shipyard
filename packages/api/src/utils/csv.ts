import { Order } from '@shipyard/domain';

export function toCsv(rows: Record<string, any>[], columns?: string[]): string {
  if (rows.length === 0) return '';
  const cols = columns || Object.keys(rows[0]);
  let out = cols.join(',') + '\n';
  for (const row of rows) {
    let line = '';
    for (let i = 0; i < cols.length; i++) {
      const value = row[cols[i]];
      line += (i > 0 ? ',' : '') + (value === undefined || value === null ? '' : value);
    }
    out += line + '\n';
  }
  return out;
}

export function ordersToCsv(orders: Order[]): string {
  const rows = [];
  for (const order of orders) {
    for (const line of order.lines) {
      rows.push({
        orderId: order.id,
        createdAt: order.createdAt,
        customerId: order.customerId,
        status: order.status,
        sku: line.sku,
        name: line.name,
        qty: line.qty,
        unitPrice: line.unitPrice,
      });
    }
  }
  return toCsv(rows);
}
