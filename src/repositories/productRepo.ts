import { db } from '../db/store';
import { Product } from '../domain/types';
import { SimpleCache } from '../utils/cache';

const cache = new SimpleCache<Product>('products', 5 * 60 * 1000);

export const productRepo = {
  async getBySku(sku: string): Promise<Product | undefined> {
    const hit = cache.get(sku);
    if (hit) return hit;
    const product = await db.findById<Product>('products', sku);
    if (product) cache.set(sku, product);
    return product;
  },

  async findAll(): Promise<Product[]> {
    return db.findAll<Product>('products');
  },

  async findByCategory(category: string): Promise<Product[]> {
    return db.findWhere<Product>('products', (p) => p.category === category);
  },

  async insert(product: Product): Promise<Product> {
    return db.insert('products', product);
  },

  async update(sku: string, patch: Partial<Product>): Promise<Product | undefined> {
    return db.update<Product>('products', sku, patch);
  },

  async updateStock(sku: string, stock: number): Promise<Product | undefined> {
    cache.delete(sku);
    return db.update<Product>('products', sku, { stock });
  },

  clearCache() {
    cache.clear();
  },
};
