import { describe, expect, it } from 'vitest';
import { calculatePrice } from '../../src/services/pricingService';
import { Customer, Product } from '../../src/domain/types';

const product = (price: number): Product => ({
  id: 'SKU-T',
  sku: 'SKU-T',
  name: 'Test product',
  category: 'tools',
  price,
  stock: 1000,
  createdAt: '',
});

const customer = (overrides: Partial<Customer> = {}): Customer => ({
  id: 'cus_t',
  name: 'Test Customer',
  email: 'test@example.com',
  tier: 'standard',
  region: 'NL',
  ...overrides,
});

describe('calculatePrice', () => {
  it('charges shipping on small orders for standard customers', () => {
    const price = calculatePrice([{ product: product(10), qty: 2 }], customer());
    expect(price.subtotal).toBe(20);
    expect(price.discount).toBe(0);
    expect(price.shipping).toBe(4.95);
    expect(price.tax).toBeCloseTo(4.2, 2);
    expect(price.total).toBeCloseTo(29.15, 2);
  });

  it('ships for free from 50 EUR', () => {
    const price = calculatePrice([{ product: product(10), qty: 5 }], customer());
    expect(price.shipping).toBe(0);
    expect(price.total).toBeCloseTo(60.5, 2);
  });

  it('gives gold customers 5% off', () => {
    const price = calculatePrice([{ product: product(100), qty: 1 }], customer({ tier: 'gold' }));
    expect(price.discount).toBe(5);
    expect(price.total).toBeCloseTo(114.95, 2);
  });

  it('stacks platinum discount with WELCOME10', () => {
    const price = calculatePrice([{ product: product(100), qty: 1 }], customer({ tier: 'platinum' }), 'welcome10');
    expect(price.discount).toBe(20);
    expect(price.total).toBeCloseTo(96.8, 2);
  });

  it('waives shipping with FREESHIP', () => {
    const price = calculatePrice([{ product: product(10), qty: 2 }], customer(), 'FREESHIP');
    expect(price.shipping).toBe(0);
    expect(price.total).toBeCloseTo(24.2, 2);
  });

  it('applies the bulk discount to large lines', () => {
    const price = calculatePrice([{ product: product(10), qty: 12 }], customer());
    expect(price.discount).toBeCloseTo(3.6, 2);
    expect(price.total).toBeCloseTo(140.84, 2);
  });

  it('adds the remote-region surcharge', () => {
    const price = calculatePrice([{ product: product(100), qty: 1 }], customer({ region: 'EU-REMOTE' }));
    expect(price.shipping).toBe(12.5);
    expect(price.total).toBeCloseTo(133.5, 2);
  });
});
