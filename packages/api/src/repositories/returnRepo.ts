import { db } from '../db';
import { OrderReturn } from '@shipyard/domain';

export const returnRepo = {
  findAll(): Promise<OrderReturn[]> {
    return db.findAll<OrderReturn>('returns');
  },

  findByOrder(orderId: string): Promise<OrderReturn[]> {
    return db.findWhere<OrderReturn>('returns', (r) => r.orderId === orderId);
  },

  insert(orderReturn: OrderReturn): Promise<OrderReturn> {
    return db.insert('returns', orderReturn);
  },
};
