export type CustomerTier = 'standard' | 'gold' | 'platinum';

export interface Product {
  id: string; // same as sku
  sku: string;
  name: string;
  category: string;
  price: number; // EUR
  stock: number;
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  tier: CustomerTier;
  region: string;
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
  status: OrderStatus;
  coupon?: string;
  subtotal: number;
  discount: number;
  tax: number;
  shipping: number;
  total: number;
  createdAt: string; // see utils/dates TIMESTAMP_FORMAT
  updatedAt?: string;
}

export class NotFoundError extends Error {
  status = 404;
}

export class ValidationError extends Error {
  status = 400;
}
