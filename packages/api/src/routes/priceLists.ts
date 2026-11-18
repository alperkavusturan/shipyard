import { Router } from 'express';
import { priceListRepo } from '../repositories/priceListRepo';

export const priceListsRouter = Router();

priceListsRouter.get('/', async (req, res, next) => {
  try {
    res.json(await priceListRepo.findAll());
  } catch (e) {
    next(e);
  }
});

priceListsRouter.get('/:id', async (req, res, next) => {
  try {
    const priceList = await priceListRepo.getById(req.params.id);
    if (!priceList) return res.status(404).json({ error: 'Price list not found' });
    res.json(priceList);
  } catch (e) {
    next(e);
  }
});

// body: { prices: { "SKU-00001": 12.5, ... } }  (merged into the existing list)
priceListsRouter.put('/:id/prices', async (req, res, next) => {
  try {
    const prices = req.body && req.body.prices;
    if (!prices || typeof prices !== 'object') return res.status(400).json({ error: 'prices object is required' });
    for (const sku of Object.keys(prices)) {
      if (typeof prices[sku] !== 'number' || prices[sku] <= 0) {
        return res.status(400).json({ error: `invalid price for ${sku}` });
      }
    }
    const updated = await priceListRepo.setPrices(req.params.id, prices);
    if (!updated) return res.status(404).json({ error: 'Price list not found' });
    res.json(updated);
  } catch (e) {
    next(e);
  }
});
