import { Router } from 'express';
import { orderService } from '../services/orderService';
import { createReturn, listReturns } from '../services/returnService';
import { formatMoney } from '@shipyard/domain';

export const ordersRouter = Router();

ordersRouter.get('/', async (req, res, next) => {
  try {
    const result = await orderService.listOrders({
      customerId: req.query.customerId as string,
      status: req.query.status as string,
      page: Number(req.query.page) || 1,
      pageSize: Number(req.query.pageSize) || 20,
    });
    res.json(result);
  } catch (e) {
    next(e);
  }
});

ordersRouter.get('/:id', async (req, res, next) => {
  try {
    const order = await orderService.getOrder(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json(order);
  } catch (e) {
    next(e);
  }
});

ordersRouter.get('/:id/invoice', async (req, res) => {
  const order = await orderService.getOrder(req.params.id);
  const lines = order.lines.map((l) => `${l.qty} x ${l.name} (${l.sku})  ${formatMoney(l.unitPrice * l.qty)}`);
  const text = [
    `INVOICE ${order.id}`,
    `Date: ${order.createdAt}`,
    '',
    ...lines,
    '',
    `Subtotal: ${formatMoney(order.subtotal)}`,
    `Discount: -${formatMoney(order.discount)}`,
    `Shipping: ${formatMoney(order.shipping)}`,
    `VAT: ${formatMoney(order.tax)}`,
    `Total: ${formatMoney(order.total)}`,
  ].join('\n');
  res.type('text/plain').send(text);
});

ordersRouter.post('/', async (req, res, next) => {
  try {
    const order = await orderService.createOrder(req.body);
    res.status(201).json(order);
  } catch (e) {
    next(e);
  }
});

ordersRouter.post('/:id/cancel', async (req, res, next) => {
  try {
    res.json(await orderService.cancelOrder(req.params.id));
  } catch (e) {
    next(e);
  }
});

ordersRouter.post('/:id/ship', async (req, res, next) => {
  try {
    res.json(await orderService.shipOrder(req.params.id));
  } catch (e) {
    next(e);
  }
});

ordersRouter.post('/:id/returns', async (req, res, next) => {
  try {
    const result = await createReturn(req.params.id, req.body && req.body.lines);
    res.status(201).json(result);
  } catch (e) {
    next(e);
  }
});

ordersRouter.get('/:id/returns', async (req, res, next) => {
  try {
    res.json(await listReturns(req.params.id));
  } catch (e) {
    next(e);
  }
});
