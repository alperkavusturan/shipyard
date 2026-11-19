import { Clock, formatTimestamp, Invoice, Order, roundMoney, systemClock } from '@shipyard/domain';
import { invoiceRepo } from '../repositories/invoiceRepo';
import { generateId } from '../utils/helpers';

export function formatInvoiceNumber(year: number, sequence: number): string {
  return `INV-${year}-${String(sequence).padStart(6, '0')}`;
}

export async function nextInvoiceSequence(year: number): Promise<number> {
  const invoices = await invoiceRepo.findByYear(year);
  let max = 0;
  for (const invoice of invoices) {
    if (invoice.sequence > max) max = invoice.sequence;
  }
  return max + 1;
}

export async function issueInvoice(order: Order, clock: Clock = systemClock): Promise<Invoice> {
  const now = clock.now();
  const year = now.getUTCFullYear();
  const sequence = await nextInvoiceSequence(year);
  const invoice: Invoice = {
    id: generateId('inv'),
    number: formatInvoiceNumber(year, sequence),
    year,
    sequence,
    orderId: order.id,
    customerId: order.customerId,
    issuedAt: formatTimestamp(now),
    net: roundMoney(order.subtotal - order.discount),
    shipping: order.shipping,
    tax: order.tax,
    total: order.total,
  };
  await invoiceRepo.insert(invoice);
  return invoice;
}

/** Cancelled orders must not show up as revenue, so their invoice is removed. */
export async function voidInvoiceForOrder(orderId: string): Promise<void> {
  const invoice = await invoiceRepo.findByOrder(orderId);
  if (invoice) await invoiceRepo.delete(invoice.id);
}
