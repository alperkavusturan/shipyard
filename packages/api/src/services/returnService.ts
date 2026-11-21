import { Clock, formatTimestamp, NotFoundError, OrderReturn, ReturnLine, roundMoney, systemClock, ValidationError } from '@shipyard/domain';
import { orderRepo } from '../repositories/orderRepo';
import { returnRepo } from '../repositories/returnRepo';
import { inventoryRepo } from '../repositories/inventoryRepo';
import { generateId } from '../utils/helpers';

const VAT = 0.21;

export async function createReturn(orderId: string, lines: ReturnLine[], clock: Clock = systemClock): Promise<OrderReturn> {
  const order = await orderRepo.getById(orderId);
  if (!order) throw new NotFoundError(`Order ${orderId} not found`);
  if (order.status !== 'shipped') throw new ValidationError('Only shipped orders can be returned');
  if (!Array.isArray(lines) || lines.length === 0) throw new ValidationError('a return needs at least one line');

  let refundNet = 0;
  for (const line of lines) {
    const ordered = order.lines.find((l) => l.sku === line.sku);
    if (!ordered) throw new ValidationError(`${line.sku} is not part of order ${orderId}`);
    if (!Number.isInteger(line.qty) || line.qty <= 0) throw new ValidationError('qty must be a positive integer');
    if (line.qty > ordered.qty) throw new ValidationError(`cannot return more ${line.sku} than ordered`);
    refundNet += ordered.unitPrice * line.qty;
  }

  const refundTax = roundMoney(refundNet * VAT);
  const orderReturn: OrderReturn = {
    id: generateId('rma'),
    orderId,
    customerId: order.customerId,
    lines,
    refundNet: roundMoney(refundNet),
    refundTax,
    refundTotal: roundMoney(refundNet + refundTax),
    createdAt: formatTimestamp(clock.now()),
  };
  await returnRepo.insert(orderReturn);

  // put the goods back on the shelf
  const warehouseId = order.shipments[0].warehouseId;
  for (const line of lines) {
    await inventoryRepo.adjust(warehouseId, line.sku, line.qty);
  }

  return orderReturn;
}

export function listReturns(orderId?: string): Promise<OrderReturn[]> {
  return orderId ? returnRepo.findByOrder(orderId) : returnRepo.findAll();
}
