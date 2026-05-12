import { db } from '../db/store';
import { Product } from '../domain/types';

export const productRepo = {
  async getBySku(sku: string): Promise<Product | undefined> {
    return db.findById<Product>('products', sku);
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
    return db.update<Product>('products', sku, { stock });
  },
};
