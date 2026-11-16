import { beforeEach, describe, expect, it } from 'vitest';
import { resetAndSeed } from '../helpers';
import { allocate, InsufficientStockError, lowStock, release } from '../../src/services/inventoryService';
import { inventoryRepo } from '../../src/repositories/inventoryRepo';

async function levels(sku: string) {
  const out: Record<string, number> = {};
  for (const l of await inventoryRepo.levelsForSku(sku)) out[l.warehouseId] = l.qty;
  return out;
}

describe('inventoryService', () => {
  beforeEach(async () => {
    await resetAndSeed();
    // SKU-00001 lives in WH-AMS (NL) and WH-RTM (NL); SKU-00002 in WH-RTM (NL) and WH-ANR (BE)
    await inventoryRepo.set('WH-AMS', 'SKU-00001', 10);
    await inventoryRepo.set('WH-RTM', 'SKU-00001', 30);
    await inventoryRepo.set('WH-RTM', 'SKU-00002', 5);
    await inventoryRepo.set('WH-ANR', 'SKU-00002', 50);
  });

  it('prefers warehouses in the customer region, most stock first', async () => {
    const shipments = await allocate([{ sku: 'SKU-00001', qty: 4 }], 'NL');
    expect(shipments).toEqual([{ warehouseId: 'WH-RTM', lines: [{ sku: 'SKU-00001', qty: 4 }] }]);
    expect(await levels('SKU-00001')).toEqual({ 'WH-AMS': 10, 'WH-RTM': 26 });
  });

  it('uses a local warehouse even when a remote one has more stock', async () => {
    const shipments = await allocate([{ sku: 'SKU-00002', qty: 3 }], 'NL');
    expect(shipments[0].warehouseId).toBe('WH-RTM');
  });

  it('splits a line across warehouses', async () => {
    const shipments = await allocate([{ sku: 'SKU-00002', qty: 8 }], 'NL');
    expect(shipments).toHaveLength(2);
    expect(await levels('SKU-00002')).toEqual({ 'WH-RTM': 0, 'WH-ANR': 47 });
  });

  it('rejects allocations larger than the total stock', async () => {
    await expect(allocate([{ sku: 'SKU-00001', qty: 41 }], 'NL')).rejects.toBeInstanceOf(InsufficientStockError);
    expect(await levels('SKU-00001')).toEqual({ 'WH-AMS': 10, 'WH-RTM': 30 });
  });

  it('releases stock back to the shipping warehouse', async () => {
    const shipments = await allocate([{ sku: 'SKU-00001', qty: 35 }], 'NL');
    await release(shipments);
    expect(await levels('SKU-00001')).toEqual({ 'WH-AMS': 10, 'WH-RTM': 30 });
  });

  it('lists low stock by total across warehouses', async () => {
    await inventoryRepo.set('WH-RTM', 'SKU-00001', 1);
    await inventoryRepo.set('WH-AMS', 'SKU-00001', 1);
    const low = await lowStock(5);
    expect(low[0]).toEqual({ sku: 'SKU-00001', stock: 2 });
  });
});
