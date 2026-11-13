import { productRepo } from '../repositories/productRepo';
import { reservationFailures } from '../observability/metrics';
import { NotFoundError, Product } from '@shipyard/domain';

export class InsufficientStockError extends Error {
  status = 409;

  constructor(public sku: string, public requested: number, public available: number) {
    super(`Insufficient stock for ${sku}: requested ${requested}, available ${available}`);
  }
}

export async function reserveStock(sku: string, qty: number): Promise<void> {
  const product = await productRepo.getBySku(sku);
  if (!product) throw new NotFoundError(`Unknown sku ${sku}`);
  if (product.stock < qty) {
    reservationFailures.inc();
    throw new InsufficientStockError(sku, qty, product.stock);
  }
  await productRepo.updateStock(sku, product.stock - qty);
}

export async function releaseStock(sku: string, qty: number): Promise<void> {
  const product = await productRepo.getBySku(sku);
  if (!product) return;
  await productRepo.updateStock(sku, product.stock + qty);
}

export async function lowStock(threshold = 20): Promise<Product[]> {
  const all = await productRepo.findAll();
  return all.filter((p) => p.stock < threshold).sort((a, b) => a.stock - b.stock);
}
