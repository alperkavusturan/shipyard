import { customerRepo } from '../repositories/customerRepo';
import { productRepo } from '../repositories/productRepo';
import { orderRepo } from '../repositories/orderRepo';
import { priceListRepo } from '../repositories/priceListRepo';
import { priceOrder, PricedLine } from './pricingService';
import { allocate, release } from './inventoryService';
import { issueInvoice, voidInvoiceForOrder } from './invoiceService';
import { Clock, NotFoundError, Order, systemClock, ValidationError } from '@shipyard/domain';
import { formatTimestamp } from '@shipyard/domain';
import { generateId, paginate } from '../utils/helpers';
import { ordersCreated, orderValue } from '../observability/metrics';
import { logger } from '../observability/logger';
import { notifier } from '@shipyard/notifications';
import { emitOrderEvent } from '../events';

export interface OrderFilter {
  customerId?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export class OrderService {
  clock: Clock = systemClock;

  async createOrder(input: any): Promise<Order> {
    if (!input || !input.customerId) throw new ValidationError('customerId is required');
    if (!Array.isArray(input.lines) || input.lines.length === 0) {
      throw new ValidationError('order must contain at least one line');
    }
    for (const line of input.lines) {
      if (!line.sku) throw new ValidationError('line.sku is required');
      if (typeof line.qty !== 'number' || line.qty <= 0) {
        throw new ValidationError('line.qty must be a positive number');
      }
    }

    const customer = await customerRepo.getById(input.customerId);
    if (!customer) throw new NotFoundError(`Customer ${input.customerId} not found`);

    const resolved: PricedLine[] = [];
    for (const line of input.lines) {
      const product = await productRepo.getBySku(line.sku);
      if (!product) throw new NotFoundError(`Product ${line.sku} not found`);
      const contractPrice = customer.priceListId
        ? await priceListRepo.getContractPrice(customer.priceListId, product.sku)
        : undefined;
      resolved.push({ product, qty: line.qty, unitPrice: contractPrice });
    }

    const price = await priceOrder(resolved, customer, input.coupon, this.clock);

    const shipments = await allocate(
      resolved.map((r) => ({ sku: r.product.sku, qty: r.qty })),
      customer.region,
    );

    const now = formatTimestamp(new Date());
    const order: Order = {
      id: generateId('ord'),
      customerId: customer.id,
      lines: resolved.map((r) => ({
        sku: r.product.sku,
        name: r.product.name,
        qty: r.qty,
        unitPrice: r.unitPrice !== undefined ? r.unitPrice : r.product.price,
      })),
      shipments,
      status: 'pending',
      coupon: input.coupon,
      ...price,
      createdAt: now,
      updatedAt: now,
    };

    const invoice = await issueInvoice(order, this.clock);
    order.invoiceNumber = invoice.number;

    await orderRepo.insert(order);
    ordersCreated.inc({ tier: customer.tier });
    orderValue.observe({ tier: customer.tier, customer: customer.id }, order.total);
    emitOrderEvent('order.created', order);
    logger.info('order created', { orderId: order.id, customer: customer.email, total: order.total });

    notifier.sendOrderConfirmation(customer, order, function (err) {
      if (err) logger.error('failed to send order confirmation', { orderId: order.id, error: err.message });
    });

    return order;
  }

  async getOrder(id: string): Promise<Order | undefined> {
    return orderRepo.getById(id);
  }

  async listOrders(filter: OrderFilter = {}) {
    let orders = await orderRepo.findAll();
    if (filter.customerId) orders = orders.filter((o) => o.customerId === filter.customerId);
    if (filter.status) orders = orders.filter((o) => o.status === filter.status);
    // newest first
    orders = orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return paginate(orders, filter.page, filter.pageSize);
  }

  async cancelOrder(id: string): Promise<Order> {
    const order = await orderRepo.getById(id);
    if (!order) throw new NotFoundError(`Order ${id} not found`);
    if (order.status === 'shipped') throw new ValidationError('Cannot cancel a shipped order');

    await release(order.shipments);
    await voidInvoiceForOrder(order.id);
    const cancelled = await orderRepo.update(id, { status: 'cancelled', updatedAt: formatTimestamp(new Date()) });
    emitOrderEvent('order.cancelled', cancelled);
    return cancelled;
  }

  async shipOrder(id: string): Promise<Order> {
    const order = await orderRepo.getById(id);
    if (!order) throw new NotFoundError(`Order ${id} not found`);
    if (order.status !== 'pending') throw new ValidationError(`Cannot ship order in status ${order.status}`);

    const updated = await orderRepo.update(id, { status: 'shipped', updatedAt: formatTimestamp(new Date()) });
    const customer = await customerRepo.getById(order.customerId);
    notifier.sendShippingNotice(customer, updated, function (err) {
      if (err) logger.error('failed to send shipping notice', { orderId: id, error: err.message });
    });
    return updated;
  }
}

export const orderService = new OrderService();
