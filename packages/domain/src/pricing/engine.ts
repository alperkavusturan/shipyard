import { Customer } from '../types';
import { convertFromEur, Currency, roundMoney } from '../money';
import { PricedLine, unitPriceOf } from './lines';
import { AppliedPromotion, evaluatePromotions, Promotion } from './promotions';

export interface PriceBreakdown {
  subtotal: number;
  discount: number;
  tax: number;
  shipping: number;
  total: number;
  currency: Currency;
  promotions: AppliedPromotion[];
}

export interface PricingOptions {
  promotions?: Promotion[];
  now?: Date;
  /** Currency to express the result in. Prices and thresholds are defined in EUR. */
  currency?: Currency;
}

const TAX_RATE = parseFloat(process.env.TAX_RATE || '0.21');

export function calculatePrice(
  lines: PricedLine[],
  customer: Customer,
  couponCode?: string,
  options: PricingOptions = {},
): PriceBreakdown {
  let subtotal = 0;
  for (const l of lines) subtotal += unitPriceOf(l) * l.qty;

  let discount = 0;
  if (customer.tier === 'gold') discount += subtotal * 0.05;
  if (customer.tier === 'platinum') discount += subtotal * 0.1;

  for (const l of lines) {
    if (l.qty > 10) discount += unitPriceOf(l) * l.qty * 0.03;
  }

  const coupon = couponCode ? couponCode.toUpperCase() : undefined;
  if (coupon === 'WELCOME10') discount += subtotal * 0.1;
  if (coupon === 'BLACKFRIDAY') discount += subtotal * 0.25;

  const promotions = evaluatePromotions(lines, options.promotions || [], options.now || new Date());
  for (const p of promotions) discount += p.amount;

  const afterDiscount = subtotal - discount;

  let shipping = 0;
  if (afterDiscount < 50 && coupon !== 'FREESHIP') shipping = 4.95;
  if (customer.region === 'EU-REMOTE') shipping += 12.5;

  const tax = roundMoney(afterDiscount * TAX_RATE);
  const total = roundMoney(afterDiscount + tax + shipping);

  const currency = options.currency || 'EUR';
  return {
    subtotal: convertFromEur(subtotal, currency),
    discount: convertFromEur(discount, currency),
    tax: convertFromEur(tax, currency),
    shipping: convertFromEur(shipping, currency),
    total: convertFromEur(total, currency),
    currency,
    promotions,
  };
}
