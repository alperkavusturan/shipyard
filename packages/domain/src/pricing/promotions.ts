import { PricedLine, unitPriceOf } from './lines';

interface PromotionBase {
  id: string;
  name: string;
  startsAt: string; // ISO-8601, inclusive
  endsAt: string; // ISO-8601, exclusive
}

export interface CategoryPercentPromotion extends PromotionBase {
  kind: 'category_percent';
  category: string;
  percent: number;
}

export interface BuyXGetYPromotion extends PromotionBase {
  kind: 'buy_x_get_y';
  sku: string;
  buy: number;
  free: number;
}

export interface ThresholdPromotion extends PromotionBase {
  kind: 'threshold';
  minSubtotal: number;
  amountOff: number;
}

export type Promotion = CategoryPercentPromotion | BuyXGetYPromotion | ThresholdPromotion;

export interface AppliedPromotion {
  promotionId: string;
  amount: number;
}

export function isPromotionActive(promotion: Promotion, now: Date): boolean {
  const iso = now.toISOString();
  return promotion.startsAt <= iso && iso < promotion.endsAt;
}

export function evaluatePromotions(lines: PricedLine[], promotions: Promotion[], now: Date): AppliedPromotion[] {
  const subtotal = lines.reduce((sum, l) => sum + unitPriceOf(l) * l.qty, 0);
  const applied: AppliedPromotion[] = [];

  for (const promotion of promotions) {
    if (!isPromotionActive(promotion, now)) continue;
    let amount = 0;
    switch (promotion.kind) {
      case 'category_percent':
        for (const l of lines) {
          if (l.product.category === promotion.category) {
            amount += unitPriceOf(l) * l.qty * (promotion.percent / 100);
          }
        }
        break;
      case 'buy_x_get_y':
        for (const l of lines) {
          if (l.product.sku !== promotion.sku) continue;
          const groups = Math.floor(l.qty / (promotion.buy + promotion.free));
          amount += groups * promotion.free * unitPriceOf(l);
        }
        break;
      case 'threshold':
        if (subtotal >= promotion.minSubtotal) amount = promotion.amountOff;
        break;
    }
    if (amount > 0) applied.push({ promotionId: promotion.id, amount: Math.round(amount * 100) / 100 });
  }

  return applied;
}
