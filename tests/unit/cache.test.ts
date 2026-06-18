import { describe, expect, it } from 'vitest';
import { SimpleCache } from '../../src/utils/cache';

describe('SimpleCache', () => {
  it('stores and returns values', () => {
    const cache = new SimpleCache<number>('test');
    cache.set('a', 1);
    expect(cache.get('a')).toBe(1);
    expect(cache.size).toBe(1);
  });

  it('deletes values', () => {
    const cache = new SimpleCache<number>('test');
    cache.set('a', 1);
    cache.delete('a');
    expect(cache.get('a')).toBeUndefined();
  });

  it('clears everything', () => {
    const cache = new SimpleCache<number>('test');
    cache.set('a', 1);
    cache.set('b', 2);
    cache.clear();
    expect(cache.size).toBe(0);
  });
});
