import { db } from '../db';
import { Order } from '@shipyard/domain';

export const orderRepo = {
  getById(id: string): Promise<Order | undefined> {
    return db.findById<Order>('orders', id);
  },

  findAll(): Promise<Order[]> {
    return db.findAll<Order>('orders');
  },

  findByCustomer(customerId: string): Promise<Order[]> {
    return db.findWhere<Order>('orders', (o) => o.customerId === customerId);
  },

  insert(order: Order): Promise<Order> {
    return db.insert('orders', order as any);
  },

  update(id: string, patch: Partial<Order>): Promise<Order | undefined> {
    return db.update<any>('orders', id, patch);
  },
};
