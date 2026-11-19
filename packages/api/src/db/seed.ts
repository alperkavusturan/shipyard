import { InMemoryStore } from '@shipyard/store';
import { db } from './index';
import { Customer, CustomerTier, Order, OrderLine, Product, Promotion, Shipment, Warehouse } from '@shipyard/domain';
import { formatTimestamp } from '@shipyard/domain';
import { config } from '../config';
import { logger } from '../observability/logger';

export interface SeedOptions {
  products?: number;
  customers?: number;
  orders?: number;
  seed?: number;
}

export function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CATEGORIES = ['fasteners', 'tools', 'electrical', 'plumbing', 'safety', 'paint'];
const NAMES: Record<string, string[]> = {
  fasteners: ['Bolt, hex M8', 'Wood screw 4x40', 'Washer, flat', 'Wall anchor'],
  tools: ['Claw hammer', 'Adjustable wrench', 'Screwdriver set', 'Tape measure 5m'],
  electrical: ['Cable 3x1.5mm', 'Wall switch', 'Socket, double', 'LED bulb E27'],
  plumbing: ['PVC elbow 90°', 'Ball valve 1/2"', 'Teflon tape', 'Hose clamp'],
  safety: ['Work gloves "Pro"', 'Safety glasses', 'Ear muffs', 'Hi-vis vest'],
  paint: ['Primer, white', 'Brush 50mm', 'Paint roller', 'Masking tape'],
};
const FIRST = ['Anna', 'Bram', 'Chen', 'Daan', 'Eva', 'Femke', 'Gijs', 'Hana', 'Ivo', 'Jade', 'Kees', 'Lotte', 'Milan', 'Noor', 'Omar', 'Pien'];
const LAST = ['de Vries', 'Jansen', 'Bakker', 'Visser', 'Smit', 'Meijer', 'Mulder', 'de Boer', 'Bos', 'Vos'];
const REGIONS = ['NL', 'NL', 'NL', 'BE', 'DE', 'EU-REMOTE'];

export const WAREHOUSES: Warehouse[] = [
  { id: 'WH-AMS', name: 'Amsterdam', region: 'NL' },
  { id: 'WH-RTM', name: 'Rotterdam', region: 'NL' },
  { id: 'WH-ANR', name: 'Antwerp', region: 'BE' },
  { id: 'WH-DUS', name: 'Düsseldorf', region: 'DE' },
];

export const PROMOTIONS: Promotion[] = [
  {
    id: 'PROMO-PAINT10',
    name: 'Paint season: 10% off all paint',
    kind: 'category_percent',
    category: 'paint',
    percent: 10,
    startsAt: '2026-11-01T00:00:00.000Z',
    endsAt: '2027-01-01T00:00:00.000Z',
  },
  {
    id: 'PROMO-3FOR2-SKU4',
    name: '3 for 2 on SKU-00004',
    kind: 'buy_x_get_y',
    sku: 'SKU-00004',
    buy: 2,
    free: 1,
    startsAt: '2026-11-15T00:00:00.000Z',
    endsAt: '2027-01-01T00:00:00.000Z',
  },
  {
    id: 'PROMO-SPEND500',
    name: 'EUR 25 off orders over EUR 500',
    kind: 'threshold',
    minSubtotal: 500,
    amountOff: 25,
    startsAt: '2026-11-01T00:00:00.000Z',
    endsAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'PROMO-SUMMER-TOOLS',
    name: 'Summer sale: 15% off tools',
    kind: 'category_percent',
    category: 'tools',
    percent: 15,
    startsAt: '2026-06-01T00:00:00.000Z',
    endsAt: '2026-09-01T00:00:00.000Z',
  },
];

const DAY = 24 * 60 * 60 * 1000;
// Fixed anchor so seeded data is identical on every run.
const BASE_DATE = Date.UTC(2026, 9, 1, 12, 0, 0);

export async function seed(store: InMemoryStore, options: SeedOptions = {}) {
  const { products = 60, customers = 40, orders = 200, seed = 42 } = options;
  const rand = mulberry32(seed);
  const pick = <T>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];

  for (const warehouse of WAREHOUSES) {
    await store.insert('warehouses', { ...warehouse });
  }

  for (const promotion of PROMOTIONS) {
    await store.insert('promotions', { ...promotion });
  }

  const productList: Product[] = [];
  const primaryWarehouse = new Map<string, string>();
  for (let i = 0; i < products; i++) {
    const category = CATEGORIES[i % CATEGORIES.length];
    const sku = `SKU-${String(i + 1).padStart(5, '0')}`;
    const product: Product = {
      id: sku,
      sku,
      name: `${pick(NAMES[category])} #${i + 1}`,
      category,
      price: Math.round((1 + rand() * 120) * 100) / 100,
      createdAt: formatTimestamp(new Date(BASE_DATE - 200 * DAY)),
    };
    productList.push(product);
    await store.insert('products', product);

    // 60% of the stock in the primary warehouse, the rest in the next one
    const total = Math.floor(rand() * 500) + 5;
    const primary = WAREHOUSES[i % WAREHOUSES.length].id;
    const secondary = WAREHOUSES[(i + 1) % WAREHOUSES.length].id;
    const primaryQty = Math.ceil(total * 0.6);
    primaryWarehouse.set(sku, primary);
    await store.insert('stock_levels', { id: `${primary}:${sku}`, warehouseId: primary, sku, qty: primaryQty });
    await store.insert('stock_levels', { id: `${secondary}:${sku}`, warehouseId: secondary, sku, qty: total - primaryQty });
  }

  const customerList: Customer[] = [];
  for (let i = 0; i < customers; i++) {
    const first = pick(FIRST);
    const last = pick(LAST);
    const r = rand();
    const tier: CustomerTier = r < 0.7 ? 'standard' : r < 0.92 ? 'gold' : 'platinum';
    const customer: Customer = {
      id: `cus_${i + 1}`,
      name: `${first} ${last}`,
      email: `${first}.${last}.${i + 1}@example.com`.toLowerCase().replace(/ /g, ''),
      tier,
      region: pick(REGIONS),
    };
    customerList.push(customer);
    await store.insert('customers', customer);
  }

  // B2B accounts with negotiated prices on the first ten SKUs
  const priceLists = [
    { id: 'PL-JANSEN', name: 'Bouwbedrijf Jansen contract 2026', factor: 0.8 },
    { id: 'PL-DEBOER', name: 'De Boer Installaties contract 2026', factor: 0.85 },
  ];
  for (const pl of priceLists) {
    const prices: Record<string, number> = {};
    for (const product of productList.slice(0, 10)) prices[product.sku] = Math.round(product.price * pl.factor * 100) / 100;
    await store.insert('price_lists', { id: pl.id, name: pl.name, prices });
  }
  await store.insert('customers', {
    id: 'cus_b2b_jansen',
    name: 'Bouwbedrijf Jansen BV',
    email: 'inkoop@jansen-bouw.example',
    tier: 'gold',
    region: 'NL',
    priceListId: 'PL-JANSEN',
  });
  await store.insert('customers', {
    id: 'cus_b2b_deboer',
    name: 'De Boer Installaties',
    email: 'orders@deboer-installaties.example',
    tier: 'standard',
    region: 'BE',
    priceListId: 'PL-DEBOER',
  });

  let invoiceSequence = 0;
  for (let i = 0; i < orders; i++) {
    const customer = pick(customerList);
    const lineCount = 1 + Math.floor(rand() * 4);
    const lines: OrderLine[] = [];
    for (let j = 0; j < lineCount; j++) {
      const product = pick(productList);
      lines.push({ sku: product.sku, name: product.name, qty: 1 + Math.floor(rand() * 15), unitPrice: product.price });
    }
    // simplified pricing for seed data
    const subtotal = Math.round(lines.reduce((sum, l) => sum + l.qty * l.unitPrice, 0) * 100) / 100;
    const shipping = subtotal < 50 ? 4.95 : 0;
    const tax = Math.round(subtotal * 0.21 * 100) / 100;
    const r = rand();
    const created = new Date(BASE_DATE - Math.floor(rand() * 120) * DAY - Math.floor(rand() * DAY));
    const byWarehouse = new Map<string, Shipment>();
    for (const l of lines) {
      const warehouseId = primaryWarehouse.get(l.sku);
      if (!byWarehouse.has(warehouseId)) byWarehouse.set(warehouseId, { warehouseId, lines: [] });
      byWarehouse.get(warehouseId).lines.push({ sku: l.sku, qty: l.qty });
    }
    const order: Order = {
      id: `ord_seed_${i + 1}`,
      customerId: customer.id,
      lines,
      shipments: Array.from(byWarehouse.values()),
      status: r < 0.1 ? 'cancelled' : r < 0.55 ? 'shipped' : 'pending',
      subtotal,
      discount: 0,
      tax,
      shipping,
      total: Math.round((subtotal + tax + shipping) * 100) / 100,
      createdAt: formatTimestamp(created),
    };
    if (order.status !== 'cancelled') {
      invoiceSequence++;
      order.invoiceNumber = `INV-2026-${String(invoiceSequence).padStart(6, '0')}`;
      await store.insert('invoices', {
        id: `inv_seed_${invoiceSequence}`,
        number: order.invoiceNumber,
        year: 2026,
        sequence: invoiceSequence,
        orderId: order.id,
        customerId: order.customerId,
        issuedAt: order.createdAt,
        net: order.subtotal,
        shipping: order.shipping,
        tax: order.tax,
        total: order.total,
      });
    }
    await store.insert('orders', order);
  }

  return { products, customers, orders };
}

export async function seedIfConfigured() {
  if (!config.seedOnStart) return;
  const counts = await seed(db, { products: 200, customers: 150, orders: 2000 });
  logger.info('seeded store', counts);
  db.resetStats();
}
