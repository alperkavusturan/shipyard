import { Router } from 'express';
import { invoiceRepo } from '../repositories/invoiceRepo';

export const invoicesRouter = Router();

invoicesRouter.get('/', async (req, res, next) => {
  try {
    const year = Number(req.query.year) || new Date().getUTCFullYear();
    const invoices = await invoiceRepo.findByYear(year);
    res.json(invoices.sort((a, b) => a.sequence - b.sequence));
  } catch (e) {
    next(e);
  }
});

invoicesRouter.get('/:number', async (req, res, next) => {
  try {
    const invoice = await invoiceRepo.getByNumber(req.params.number);
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
    res.json(invoice);
  } catch (e) {
    next(e);
  }
});
