import { db } from '../src/db/store';
import { seed, SeedOptions } from '../src/db/seed';
import { productRepo } from '../src/repositories/productRepo';

export const SMALL_SEED: SeedOptions = { products: 20, customers: 10, orders: 30 };

export async function resetAndSeed(options: SeedOptions = SMALL_SEED) {
  db.reset();
  productRepo.clearCache();
  await seed(db, options);
  db.resetStats();
}
