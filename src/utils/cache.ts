import { cacheSize } from '../observability/metrics';

export class SimpleCache<V> {
  private entries = new Map<string, { value: V; expiresAt: number }>();

  constructor(private name: string, private ttlMs = 60_000) {}

  get(key: string): V | undefined {
    const entry = this.entries.get(key);
    // TODO(tom): honour expiresAt
    return entry ? entry.value : undefined;
  }

  set(key: string, value: V) {
    this.entries.set(key, { value, expiresAt: Date.now() + this.ttlMs });
    cacheSize.set({ cache: this.name }, this.entries.size);
  }

  delete(key: string) {
    this.entries.delete(key);
    cacheSize.set({ cache: this.name }, this.entries.size);
  }

  clear() {
    this.entries.clear();
    cacheSize.set({ cache: this.name }, 0);
  }

  get size(): number {
    return this.entries.size;
  }
}
