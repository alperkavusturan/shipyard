import { db } from '../db';
import { Invoice } from '@shipyard/domain';

export const invoiceRepo = {
  findByYear(year: number): Promise<Invoice[]> {
    return db.findWhere<Invoice>('invoices', (i) => i.year === year);
  },

  async getByNumber(number: string): Promise<Invoice | undefined> {
    const matches = await db.findWhere<Invoice>('invoices', (i) => i.number === number);
    return matches[0];
  },

  async findByOrder(orderId: string): Promise<Invoice | undefined> {
    const matches = await db.findWhere<Invoice>('invoices', (i) => i.orderId === orderId);
    return matches[0];
  },

  insert(invoice: Invoice): Promise<Invoice> {
    return db.insert('invoices', invoice);
  },

  delete(id: string): Promise<boolean> {
    return db.delete('invoices', id);
  },
};
