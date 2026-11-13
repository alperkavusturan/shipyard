import { db } from '../db';
import { Customer } from '@shipyard/domain';

export const customerRepo = {
  getById(id: string): Promise<Customer | undefined> {
    return db.findById<Customer>('customers', id);
  },

  findAll(): Promise<Customer[]> {
    return db.findAll<Customer>('customers');
  },

  async findByEmail(email: string): Promise<Customer | undefined> {
    const matches = await db.findWhere<Customer>('customers', (c) => c.email === email);
    return matches[0];
  },

  insert(customer: Customer): Promise<Customer> {
    return db.insert('customers', customer);
  },

  update(id: string, patch: Partial<Customer>): Promise<Customer | undefined> {
    return db.update<Customer>('customers', id, patch);
  },
};
