import { productRepo } from '../repositories/productRepo';
import { Product } from '@shipyard/domain';

export async function searchProducts(query: string, opts: { category?: string; limit?: number } = {}): Promise<Product[]> {
  const all = await productRepo.findAll();
  const re = new RegExp(query, 'i');
  let results = all.filter((p) => re.test(p.name) || re.test(p.sku));
  if (opts.category) {
    results = results.filter((p) => p.category === opts.category);
  }
  return results.slice(0, opts.limit || 50);
}
