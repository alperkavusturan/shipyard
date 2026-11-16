import { Router } from 'express';
import { productRepo } from '../repositories/productRepo';
import { searchProducts } from '../services/searchService';
import { formatTimestamp } from '@shipyard/domain';
import { inventoryRepo } from '../repositories/inventoryRepo';

const router = Router();

router.get('/', async (req, res) => {
  try {
    if (req.query.q) {
      const results = await searchProducts(String(req.query.q), {
        category: req.query.category as string,
        limit: Number(req.query.limit) || undefined,
      });
      return res.json(results);
    }
    let products = await productRepo.findAll();
    if (req.query.category) {
      products = products.filter((p) => p.category === req.query.category);
    }
    res.json(products);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/:sku', async (req, res) => {
  try {
    const product = await productRepo.getBySku(req.params.sku);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    const levels = await inventoryRepo.levelsForSku(product.sku);
    const stockByWarehouse: Record<string, number> = {};
    for (const l of levels) stockByWarehouse[l.warehouseId] = l.qty;
    res.json({ ...product, stock: levels.reduce((sum, l) => sum + l.qty, 0), stockByWarehouse });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.sku || typeof body.sku !== 'string') return res.status(400).json({ error: 'sku is required' });
    if (!body.name) return res.status(400).json({ error: 'name is required' });
    if (typeof body.price !== 'number' || body.price <= 0) return res.status(400).json({ error: 'price must be a positive number' });
    if (body.stock !== undefined && (typeof body.stock !== 'number' || body.stock < 0)) {
      return res.status(400).json({ error: 'stock must be >= 0' });
    }
    const product = await productRepo.insert({
      id: body.sku,
      sku: body.sku,
      name: body.name,
      category: body.category || 'uncategorized',
      price: body.price,
      createdAt: formatTimestamp(new Date()),
    });
    // new products land in the main warehouse
    await inventoryRepo.set('WH-AMS', product.sku, body.stock || 0);
    res.status(201).json(product);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.patch('/:sku', async (req, res) => {
  try {
    const product = await productRepo.getBySku(req.params.sku);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    const patch: any = {};
    if (req.body.price !== undefined) patch.price = req.body.price;
    if (req.body.name !== undefined) patch.name = req.body.name;
    if (req.body.category !== undefined) patch.category = req.body.category;
    const updated = await productRepo.update(req.params.sku, patch);
    res.json(updated);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
