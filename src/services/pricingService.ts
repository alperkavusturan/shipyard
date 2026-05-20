import { Customer, Product } from '../domain/types';
import { roundMoney } from '../domain/money';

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
  for (const l of lines) {
    subtotal += l.product.price * l.qty;
  }

  let discount = 0;

  // tier discount
  switch (customer.tier) {
    case 'gold':
      discount += subtotal * 0.05;
      break;
    case 'platinum':
      discount += subtotal * 0.1;
      break;
    default:
      break;
  }

  // bulk discount: 3% off every line with 10 or more units
  for (const l of lines) {
    if (l.qty >= 10) {
      discount += l.product.price * l.qty * 0.03;
    }
  }

  // coupons
  let freeShipping = false;
  if (couponCode) {
    switch (couponCode.toUpperCase()) {
      case 'WELCOME10':
        discount += subtotal * 0.1;
        break;
      case 'BLACKFRIDAY':
        discount += subtotal * 0.25;
        break;
      case 'FREESHIP':
        freeShipping = true;
        break;
    }
  }

  const afterDiscount = subtotal - discount;

  let shipping = 0;
  if (afterDiscount < 50 && !freeShipping) {
    shipping = 4.95;
  }
  if (customer.region === 'EU-REMOTE') {
    shipping += 12.5;
  }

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
