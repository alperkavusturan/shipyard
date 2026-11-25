import { Customer, NotFoundError, PricedLine } from '@shipyard/domain';
import { customerRepo } from '../repositories/customerRepository';
import { productRepo } from '../repositories/productRepo';
import { priceListRepo } from '../repositories/priceListRepo';

// Customers rarely change; keep them around so multi-line orders don't refetch them.
const customerMemo = new Map<string, Customer>();

async function loadCustomer(id: string): Promise<Customer> {
  let customer = customerMemo.get(id);
  if (!customer) {
    customer = await customerRepo.getById(id);
    if (!customer) throw new NotFoundError(`Customer ${id} not found`);
    customerMemo.set(id, customer);
  }
  return customer;
}

export interface LineInput {
  sku: string;
  qty: number;
}

/** Resolves products and the unit price the customer pays for each line. */
export async function resolveLines(customerId: string, lines: LineInput[]): Promise<PricedLine[]> {
  const resolved: PricedLine[] = [];
  for (const line of lines) {
    const customer = await loadCustomer(customerId);
    const product = await productRepo.getBySku(line.sku);
    if (!product) throw new NotFoundError(`Product ${line.sku} not found`);
    const unitPrice = customer.priceListId
      ? await priceListRepo.getContractPrice(customer.priceListId, product.sku)
      : undefined;
    resolved.push({ product, qty: line.qty, unitPrice });
  }
  return resolved;
}
