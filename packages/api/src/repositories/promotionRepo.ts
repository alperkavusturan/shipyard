import { db } from '../db';
import { Promotion } from '@shipyard/domain';

export const promotionRepo = {
  findAll(): Promise<Promotion[]> {
    return db.findAll<any>('promotions');
  },

  getById(id: string): Promise<Promotion | undefined> {
    return db.findById<any>('promotions', id);
  },

  insert(promotion: Promotion): Promise<Promotion> {
    return db.insert('promotions', promotion as any);
  },

  delete(id: string): Promise<boolean> {
    return db.delete('promotions', id);
  },
};
