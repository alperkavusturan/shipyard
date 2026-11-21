export type CustomerTier = 'standard' | 'gold' | 'platinum';

export interface Product {
  id: string; // same as sku
  sku: string;
  name: string;
  category: string;
  price: number; // EUR
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  tier: CustomerTier;
  region: string;
  /** B2B customers buy at contract prices from this price list. */
  priceListId?: string;
}

export interface PriceList {
  id: string;
  name: string;
  /** sku -> contract unit price (EUR) */
  prices: Record<string, number>;
}

export interface Warehouse {
  id: string;
  name: string;
  region: string;
}

export interface StockLevel {
  id: string; // `${warehouseId}:${sku}`
  warehouseId: string;
  sku: string;
  qty: number;
}

export interface ShipmentLine {
  sku: string;
  qty: number;
}

export interface Shipment {
  warehouseId: string;
  lines: ShipmentLine[];
}

export type OrderStatus = 'pending' | 'shipped' | 'cancelled';

export interface OrderLine {
  sku: string;
  name: string;
  qty: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  customerId: string;
  lines: OrderLine[];
  shipments: Shipment[];
  status: OrderStatus;
  coupon?: string;
  subtotal: number;
  discount: number;
  tax: number;
  shipping: number;
  total: number;
  promotions?: { promotionId: string; amount: number }[];
  invoiceNumber?: string;
  createdAt: string; // see dates TIMESTAMP_FORMAT
  updatedAt?: string;
}

export interface Invoice {
  id: string;
  /** INV-<year>-<6 digit sequence>. Must be unique and gapless per calendar year (Dutch tax rules). */
  number: string;
  year: number;
  sequence: number;
  orderId: string;
  customerId: string;
  issuedAt: string; // TIMESTAMP_FORMAT
  net: number; // after discounts, excl. VAT and shipping
  shipping: number;
  tax: number;
  total: number;
}

export interface ReturnLine {
  sku: string;
  qty: number;
}

export interface OrderReturn {
  id: string;
  orderId: string;
  customerId: string;
  lines: ReturnLine[];
  refundNet: number;
  refundTax: number;
  refundTotal: number;
  createdAt: string; // TIMESTAMP_FORMAT
}

export class NotFoundError extends Error {
  status = 404;
}

export class ValidationError extends Error {
  status = 400;
}

export class ConflictError extends Error {
  status = 409;
}
