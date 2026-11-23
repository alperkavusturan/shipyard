import _ from 'lodash';
import { db } from '../db';
import { orderRepo } from '../repositories/orderRepo';
import { customerRepo } from '../repositories/customerRepo';
import { Product } from '@shipyard/domain';
import { roundMoney } from '@shipyard/domain';
import { businessDayKey, dayKeyOf, dayRange, daysAgo, parseTimestamp, toDayKey } from '@shipyard/domain';
import { deepClone, uniq } from '../utils/helpers';

export async function revenueByCategory(): Promise<Record<string, number>> {
  const orders = await orderRepo.findAll();
  const totals: Record<string, number> = {};
  for (const order of orders) {
    if (order.status === 'cancelled') continue;
    for (const line of order.lines) {
      const product = await db.findById<Product>('products', line.sku);
      const category = product ? product.category : 'unknown';
      totals[category] = (totals[category] || 0) + line.unitPrice * line.qty;
    }
  }
  for (const key of Object.keys(totals)) totals[key] = roundMoney(totals[key]);
  return totals;
}

export async function topCustomers(limit = 10) {
  const customers = await customerRepo.findAll();
  const orders = await orderRepo.findAll();
  const rows = customers.map((c) => {
    const theirs = orders.filter((o) => o.customerId === c.id && o.status !== 'cancelled');
    return {
      customerId: c.id,
      name: c.name,
      email: c.email,
      orders: theirs.length,
      spent: roundMoney(_.sumBy(theirs, 'total')),
    };
  });
  return _.orderBy(rows, ['spent'], ['desc']).slice(0, limit);
}

export async function dailySales(days = 30, until: Date = new Date()) {
  const orders = deepClone(await orderRepo.findAll());
  const from = daysAgo(days, until);
  const buckets: Record<string, { orders: number; revenue: number }> = {};
  for (let i = days - 1; i >= 0; i--) {
    buckets[dayKeyOf(daysAgo(i, until))] = { orders: 0, revenue: 0 };
  }
  for (const order of orders) {
    const created = parseTimestamp(order.createdAt);
    if (created < from || created > until || order.status === 'cancelled') continue;
    const key = toDayKey(order.createdAt);
    if (!buckets[key]) continue;
    buckets[key].orders++;
    buckets[key].revenue = roundMoney(buckets[key].revenue + order.total);
  }
  return Object.keys(buckets).map((day) => ({ day, ...buckets[day] }));
}

export async function productsNeverOrdered(): Promise<Product[]> {
  const products = await db.findAll<Product>('products');
  const orders = await orderRepo.findAll();
  let ordered: string[] = [];
  for (const order of orders) {
    for (const line of order.lines) ordered.push(line.sku);
  }
  ordered = uniq(ordered);
  return products.filter((p) => ordered.indexOf(p.sku) === -1);
}

export async function salesSummary(until?: Date) {
  const revenue = await revenueByCategory();
  const top = await topCustomers(5);
  const last7Days = await dailySales(7, until);
  const neverOrdered = await productsNeverOrdered();
  return {
    revenue,
    topCustomers: top,
    last7Days,
    neverOrderedCount: neverOrdered.length,
  };
}

/**
 * Net sales per Amsterdam business day, for finance's daily reconciliation.
 * `from` and `to` are inclusive YYYY-MM-DD dates.
 */
export async function businessDailySales(from: string, to: string) {
  const orders = await orderRepo.findAll();
  const buckets: Record<string, { orders: number; net: number }> = {};
  for (const day of dayRange(from, to)) buckets[day] = { orders: 0, net: 0 };
  for (const order of orders) {
    if (order.status === 'cancelled') continue;
    const day = businessDayKey(order.createdAt);
    if (!buckets[day]) continue;
    buckets[day].orders++;
    buckets[day].net = roundMoney(buckets[day].net + order.subtotal - order.discount);
  }
  return Object.keys(buckets).map((day) => ({ day, ...buckets[day] }));
}
