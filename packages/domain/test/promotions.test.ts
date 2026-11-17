import { describe, expect, it } from 'vitest';
import { evaluatePromotions, Promotion } from '../src/pricing/promotions';
import { Product } from '../src/types';

const product = (sku: string, category: string, price: number): Product => ({
  id: sku,
  sku,
  name: sku,
  category,
  price,
  createdAt: '',
});

const window = { startsAt: '2026-11-01T00:00:00.000Z', endsAt: '2026-12-01T00:00:00.000Z' };
const NOW = new Date('2026-11-15T10:00:00Z');

describe('evaluatePromotions', () => {
  it('applies category percentage promotions', () => {
    const promos: Promotion[] = [{ id: 'p1', name: 'paint', kind: 'category_percent', category: 'paint', percent: 10, ...window }];
    const result = evaluatePromotions(
      [{ product: product('A', 'paint', 20), qty: 2 }, { product: product('B', 'tools', 50), qty: 1 }],
      promos,
      NOW,
    );
    expect(result).toEqual([{ promotionId: 'p1', amount: 4 }]);
  });

  it('gives free units for buy-x-get-y', () => {
    const promos: Promotion[] = [{ id: 'p2', name: '3for2', kind: 'buy_x_get_y', sku: 'A', buy: 2, free: 1, ...window }];
    const result = evaluatePromotions([{ product: product('A', 'paint', 9), qty: 7 }], promos, NOW);
    expect(result).toEqual([{ promotionId: 'p2', amount: 18 }]);
  });

  it('applies threshold promotions from the subtotal', () => {
    const promos: Promotion[] = [{ id: 'p3', name: 'spend', kind: 'threshold', minSubtotal: 100, amountOff: 10, ...window }];
    expect(evaluatePromotions([{ product: product('A', 'x', 50), qty: 2 }], promos, NOW)).toHaveLength(1);
    expect(evaluatePromotions([{ product: product('A', 'x', 49), qty: 2 }], promos, NOW)).toHaveLength(0);
  });

  it('ignores promotions outside their window', () => {
    const promos: Promotion[] = [{ id: 'p1', name: 'paint', kind: 'category_percent', category: 'paint', percent: 10, ...window }];
    const late = new Date('2026-12-01T00:00:00Z');
    expect(evaluatePromotions([{ product: product('A', 'paint', 20), qty: 1 }], promos, late)).toEqual([]);
  });

  it('uses contract prices when present', () => {
    const promos: Promotion[] = [{ id: 'p1', name: 'paint', kind: 'category_percent', category: 'paint', percent: 10, ...window }];
    const result = evaluatePromotions([{ product: product('A', 'paint', 20), qty: 1, unitPrice: 15 }], promos, NOW);
    expect(result[0].amount).toBe(1.5);
  });
});
