import { Router } from 'express';
import * as reports from '../services/reportService';
import { lowStock } from '../services/inventoryService';
import { orderRepo } from '../repositories/orderRepo';
import { ordersToCsv } from '../utils/csv';
import { reportDuration } from '../observability/metrics';

const router = Router();

function parseUntil(value: any): Date | undefined {
  if (!value) return undefined;
  const d = new Date(String(value));
  return isNaN(d.getTime()) ? undefined : d;
}

router.get('/revenue-by-category', async (req, res, next) => {
  const end = reportDuration.startTimer({ report: 'revenue-by-category' });
  try {
    res.json(await reports.revenueByCategory());
  } catch (e) {
    next(e);
  } finally {
    end();
  }
});

router.get('/top-customers', async (req, res, next) => {
  const end = reportDuration.startTimer({ report: 'top-customers' });
  try {
    res.json(await reports.topCustomers(Number(req.query.limit) || 10));
  } catch (e) {
    next(e);
  } finally {
    end();
  }
});

router.get('/daily-sales', async (req, res, next) => {
  try {
    const days = Number(req.query.days) || 30;
    res.json(await reports.dailySales(days, parseUntil(req.query.until)));
  } catch (e) {
    next(e);
  }
});

router.get('/business-daily', async (req, res, next) => {
  const end = reportDuration.startTimer({ report: 'business-daily' });
  try {
    const from = String(req.query.from || '');
    const to = String(req.query.to || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
      return res.status(400).json({ error: 'from and to must be YYYY-MM-DD' });
    }
    res.json(await reports.businessDailySales(from, to));
  } catch (e) {
    next(e);
  } finally {
    end();
  }
});

router.get('/never-ordered', async (req, res, next) => {
  try {
    const products = await reports.productsNeverOrdered();
    res.json({ count: products.length, products });
  } catch (e) {
    next(e);
  }
});

router.get('/low-stock', async (req, res, next) => {
  try {
    res.json(await lowStock(Number(req.query.threshold) || 20));
  } catch (e) {
    next(e);
  }
});

router.get('/summary', async (req, res, next) => {
  const end = reportDuration.startTimer({ report: 'summary' });
  try {
    res.json(await reports.salesSummary(parseUntil(req.query.until)));
  } catch (e) {
    next(e);
  } finally {
    end();
  }
});

router.get('/orders.csv', async (req, res, next) => {
  try {
    const orders = await orderRepo.findAll();
    res.type('text/csv').send(ordersToCsv(orders));
  } catch (e) {
    next(e);
  }
});

export default router;
