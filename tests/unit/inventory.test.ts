import { beforeEach, describe, expect, it } from 'vitest';
import { resetAndSeed } from '../helpers';
import { InsufficientStockError, releaseStock, reserveStock } from '../../src/services/inventoryService';
import { productRepo } from '../../src/repositories/productRepo';

describe('inventoryService', () => {
  beforeEach(async () => {
    await resetAndSeed();
  });

  it('reserves stock', async () => {
    const before = (await productRepo.getBySku('SKU-00001')).stock;
    await reserveStock('SKU-00001', 3);
    const after = (await productRepo.getBySku('SKU-00001')).stock;
    expect(after).toBe(before - 3);
  });

  it('rejects reservations larger than the available stock', async () => {
    const available = (await productRepo.getBySku('SKU-00002')).stock;
    await expect(reserveStock('SKU-00002', available + 1)).rejects.toBeInstanceOf(InsufficientStockError);
    expect((await productRepo.getBySku('SKU-00002')).stock).toBe(available);
  });

  it('releases stock', async () => {
    const before = (await productRepo.getBySku('SKU-00003')).stock;
    await releaseStock('SKU-00003', 7);
    expect((await productRepo.getBySku('SKU-00003')).stock).toBe(before + 7);
  });

  it('fails for unknown skus', async () => {
    await expect(reserveStock('NOPE', 1)).rejects.toThrow(/Unknown sku/);
  });
});
