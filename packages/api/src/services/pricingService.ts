import { calculatePrice, Clock, Customer, PriceBreakdown, PricedLine, systemClock } from '@shipyard/domain';
import { promotionRepo } from '../repositories/promotionRepo';

export { calculatePrice };
export type { PriceBreakdown, PricedLine };

export async function priceOrder(
  lines: PricedLine[],
  customer: Customer,
  coupon?: string,
  clock: Clock = systemClock,
): Promise<PriceBreakdown> {
  const promotions = await promotionRepo.findAll();
  return calculatePrice(lines, customer, coupon, {
    promotions,
    now: clock.now(),
    currency: customer.currency,
  });
}
