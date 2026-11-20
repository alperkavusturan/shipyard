import { db } from '../src/db';
import { seed, SeedOptions } from '../src/db/seed';
import { productRepo } from '../src/repositories/productRepo';
import { priceListRepo } from '../src/repositories/priceListRepo';
import { orderService } from '../src/services/orderService';
import { fixedClock } from '@shipyard/domain';
import { erpClient, queue } from '../src/jobs';

/** All tests run as if it were this moment. */
export const TEST_NOW = '2026-11-20T12:00:00.000Z';

export const SMALL_SEED: SeedOptions = { products: 20, customers: 10, orders: 30 };

export async function resetAndSeed(options: SeedOptions = SMALL_SEED) {
  db.reset();
  productRepo.clearCache();
  priceListRepo.clearCache();
  orderService.clock = fixedClock(TEST_NOW);
  queue.clear();
  erpClient.reset();
  erpClient.options = { minLatencyMs: 0, maxLatencyMs: 0, failureRate: 0 };
  await seed(db, options);
  db.resetStats();
}
