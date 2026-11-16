import { db } from '../db';
import { Warehouse } from '@shipyard/domain';

export const warehouseRepo = {
  findAll(): Promise<Warehouse[]> {
    return db.findAll<Warehouse>('warehouses');
  },

  getById(id: string): Promise<Warehouse | undefined> {
    return db.findById<Warehouse>('warehouses', id);
  },

  insert(warehouse: Warehouse): Promise<Warehouse> {
    return db.insert('warehouses', warehouse);
  },
};
