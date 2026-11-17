import { Product } from '../types';

export interface PricedLine {
  product: Product;
  qty: number;
  /** Overrides product.price, e.g. for contract prices. */
  unitPrice?: number;
}

export function unitPriceOf(line: PricedLine): number {
  return line.unitPrice !== undefined ? line.unitPrice : line.product.price;
}
