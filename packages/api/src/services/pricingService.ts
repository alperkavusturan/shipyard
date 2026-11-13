import { Customer, Product } from '@shipyard/domain';
import { roundMoney } from '@shipyard/domain';

export interface PriceBreakdown {
  subtotal: number;
  discount: number;
  tax: number;
  shipping: number;
  total: number;
}

export interface PricedLine {
  product: Product;
  qty: number;
}

const TAX_RATE = parseFloat(process.env.TAX_RATE || '0.21');

export function calculatePrice(lines: PricedLine[], customer: Customer, couponCode?: string): PriceBreakdown {
  let subtotal = 0;
  for (const l of lines) subtotal += l.product.price * l.qty;

  let discount = 0;
  if (customer.tier === 'gold') discount += subtotal * 0.05;
  if (customer.tier === 'platinum') discount += subtotal * 0.1;

  for (const l of lines) {
    if (l.qty > 10) discount += l.product.price * l.qty * 0.03;
  }

  const coupon = couponCode ? couponCode.toUpperCase() : undefined;
  if (coupon === 'WELCOME10') discount += subtotal * 0.1;
  if (coupon === 'BLACKFRIDAY') discount += subtotal * 0.25;

  const afterDiscount = subtotal - discount;

  let shipping = 0;
  if (afterDiscount < 50 && coupon !== 'FREESHIP') shipping = 4.95;
  if (customer.region === 'EU-REMOTE') shipping += 12.5;

  const tax = roundMoney(afterDiscount * TAX_RATE);
  const total = roundMoney(afterDiscount + tax + shipping);

  return {
    subtotal: roundMoney(subtotal),
    discount: roundMoney(discount),
    tax,
    shipping,
    total,
  };
}
