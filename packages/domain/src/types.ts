import type { Currency } from './money';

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
  /** Invoicing currency, EUR when not set. */
  currency?: Currency;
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
  currency?: Currency;
  promotions?: { promotionId: string; amount: number }[];
  createdAt: string; // see dates TIMESTAMP_FORMAT
  updatedAt?: string;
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
