export type QueryListener = (table: string, op: string) => void;

export type Row = { id: string; [key: string]: any };

export interface StoreOptions {
  latencyMs?: number;
}

/**
 * Tiny in-memory "database". Every call is async and counts as one round trip
 * so that we can reason about query patterns the same way we would against a
 * real database. Set STORE_LATENCY_MS to simulate network latency.
 */
export class InMemoryStore {
  private tables: Map<string, Map<string, Row>> = new Map();
  private latencyMs: number;
  private queryListener?: QueryListener;
  public stats = { queries: 0, byTable: {} as Record<string, number> };

  constructor(options: StoreOptions = {}) {
    this.latencyMs = options.latencyMs ?? 0;
  }

  setQueryListener(listener: QueryListener) {
    this.queryListener = listener;
  }

  configure(options: StoreOptions) {
    if (options.latencyMs !== undefined) this.latencyMs = options.latencyMs;
  }

  private table(name: string): Map<string, Row> {
    let t = this.tables.get(name);
    if (!t) {
      t = new Map();
      this.tables.set(name, t);
    }
    return t;
  }

  private async roundTrip(table: string, op: string) {
    this.stats.queries++;
    this.stats.byTable[table] = (this.stats.byTable[table] || 0) + 1;
    if (this.queryListener) this.queryListener(table, op);
    if (this.latencyMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, this.latencyMs));
    } else {
      await Promise.resolve();
    }
  }

  async findById<T = Row>(table: string, id: string): Promise<T | undefined> {
    await this.roundTrip(table, 'findById');
    return this.table(table).get(id) as any;
  }

  async findByIds<T = Row>(table: string, ids: string[]): Promise<T[]> {
    await this.roundTrip(table, 'findByIds');
    const t = this.table(table);
    const out = [];
    for (const id of ids) {
      const row = t.get(id);
      if (row) out.push(row);
    }
    return out;
  }

  async findAll<T = Row>(table: string): Promise<T[]> {
    await this.roundTrip(table, 'findAll');
    return Array.from(this.table(table).values()) as any;
  }

  async findWhere<T = Row>(table: string, predicate: (row: T) => boolean): Promise<T[]> {
    await this.roundTrip(table, 'findWhere');
    return (Array.from(this.table(table).values()) as any[]).filter(predicate);
  }

  async insert<T extends Row>(table: string, row: T): Promise<T> {
    await this.roundTrip(table, 'insert');
    if (this.table(table).has(row.id)) {
      throw new Error(`Duplicate id ${row.id} in ${table}`);
    }
    this.table(table).set(row.id, row);
    return row;
  }

  async update<T extends Row>(table: string, id: string, patch: Partial<T>): Promise<T | undefined> {
    await this.roundTrip(table, 'update');
    const existing = this.table(table).get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...patch, id };
    this.table(table).set(id, updated);
    return updated as T;
  }

  async delete(table: string, id: string): Promise<boolean> {
    await this.roundTrip(table, 'delete');
    return this.table(table).delete(id);
  }

  count(table: string): number {
    return this.table(table).size;
  }

  resetStats() {
    this.stats = { queries: 0, byTable: {} };
  }

  reset() {
    this.tables.clear();
    this.resetStats();
  }
}

export const db = new InMemoryStore({ latencyMs: Number(process.env.STORE_LATENCY_MS || 0) });
