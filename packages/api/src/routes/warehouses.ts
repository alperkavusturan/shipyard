import { Router } from 'express';
import { warehouseRepo } from '../repositories/warehouseRepo';
import { inventoryRepo } from '../repositories/inventoryRepo';

export const warehousesRouter = Router();

warehousesRouter.get('/', async (req, res, next) => {
  try {
    res.json(await warehouseRepo.findAll());
  } catch (e) {
    next(e);
  }
});

warehousesRouter.get('/:id/stock', async (req, res, next) => {
  try {
    const warehouse = await warehouseRepo.getById(req.params.id);
    if (!warehouse) return res.status(404).json({ error: 'Warehouse not found' });
    const levels = await inventoryRepo.levelsForWarehouse(warehouse.id);
    res.json({ warehouse, levels });
  } catch (e) {
    next(e);
  }
});

warehousesRouter.put('/:id/stock/:sku', async (req, res, next) => {
  try {
    const qty = Number(req.body && req.body.qty);
    if (!Number.isInteger(qty) || qty < 0) return res.status(400).json({ error: 'qty must be a non-negative integer' });
    res.json(await inventoryRepo.set(req.params.id, req.params.sku, qty));
  } catch (e) {
    next(e);
  }
});
