import { db } from '../db';
import { StockLevel } from '@shipyard/domain';

const levelId = (warehouseId: string, sku: string) => `${warehouseId}:${sku}`;

export const inventoryRepo = {
  levelsForSku(sku: string): Promise<StockLevel[]> {
    return db.findWhere<StockLevel>('stock_levels', (l) => l.sku === sku);
  },

  levelsForWarehouse(warehouseId: string): Promise<StockLevel[]> {
    return db.findWhere<StockLevel>('stock_levels', (l) => l.warehouseId === warehouseId);
  },

  findAll(): Promise<StockLevel[]> {
    return db.findAll<StockLevel>('stock_levels');
  },

  get(warehouseId: string, sku: string): Promise<StockLevel | undefined> {
    return db.findById<StockLevel>('stock_levels', levelId(warehouseId, sku));
  },

  async set(warehouseId: string, sku: string, qty: number): Promise<StockLevel> {
    const id = levelId(warehouseId, sku);
    const existing = await db.findById<StockLevel>('stock_levels', id);
    if (existing) return db.update<StockLevel>('stock_levels', id, { qty });
    return db.insert<StockLevel>('stock_levels', { id, warehouseId, sku, qty });
  },

  async adjust(warehouseId: string, sku: string, delta: number): Promise<StockLevel> {
    const current = await this.get(warehouseId, sku);
    return this.set(warehouseId, sku, (current ? current.qty : 0) + delta);
  },

  async totalForSku(sku: string): Promise<number> {
    const levels = await this.levelsForSku(sku);
    return levels.reduce((sum, l) => sum + l.qty, 0);
  },
};
