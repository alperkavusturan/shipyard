import { db } from '../db';
import { PriceList } from '@shipyard/domain';
import { SimpleCache } from '../utils/cache';

// Contract prices hardly ever change and are looked up for every B2B order line.
const contractPriceCache = new SimpleCache<number>('contract_prices', 10 * 60 * 1000);

export const priceListRepo = {
  findAll(): Promise<PriceList[]> {
    return db.findAll<PriceList>('price_lists');
  },

  getById(id: string): Promise<PriceList | undefined> {
    return db.findById<PriceList>('price_lists', id);
  },

  insert(priceList: PriceList): Promise<PriceList> {
    return db.insert('price_lists', priceList);
  },

  async getContractPrice(priceListId: string, sku: string): Promise<number | undefined> {
    const cached = contractPriceCache.get(sku);
    if (cached !== undefined) return cached;
    const priceList = await db.findById<PriceList>('price_lists', priceListId);
    const price = priceList ? priceList.prices[sku] : undefined;
    if (price !== undefined) contractPriceCache.set(sku, price);
    return price;
  },

  async setPrices(priceListId: string, prices: Record<string, number>): Promise<PriceList | undefined> {
    const existing = await db.findById<PriceList>('price_lists', priceListId);
    if (!existing) return undefined;
    return db.update<PriceList>('price_lists', priceListId, { prices: { ...existing.prices, ...prices } });
  },

  clearCache() {
    contractPriceCache.clear();
  },
};
