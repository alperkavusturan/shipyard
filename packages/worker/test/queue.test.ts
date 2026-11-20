import { describe, expect, it } from 'vitest';
import { JobQueue } from '../src/queue';

function clock(start = 1_000_000) {
  let t = start;
  return { now: () => t, advance: (ms: number) => (t += ms) };
}

describe('JobQueue', () => {
  it('leases jobs in FIFO order', () => {
    const q = new JobQueue();
    q.enqueue('a', 1);
    q.enqueue('b', 2);
    expect(q.lease().type).toBe('a');
    expect(q.lease().type).toBe('b');
    expect(q.lease()).toBeUndefined();
  });

  it('hides leased jobs until the lease expires', () => {
    const c = clock();
    const q = new JobQueue({ leaseMs: 100, now: c.now });
    const job = q.enqueue('a', 1);
    expect(q.lease().id).toBe(job.id);
    expect(q.lease()).toBeUndefined();
    c.advance(100);
    expect(q.lease().id).toBe(job.id);
  });

  it('removes completed jobs', () => {
    const q = new JobQueue();
    const job = q.enqueue('a', 1);
    q.lease();
    q.complete(job.id);
    expect(q.size()).toBe(0);
  });

  it('delays failed jobs with exponential backoff', () => {
    const c = clock();
    const q = new JobQueue({ baseBackoffMs: 10, now: c.now });
    const job = q.enqueue('a', 1);
    q.lease();
    q.fail(job.id, new Error('boom'));
    expect(q.get(job.id).attempts).toBe(1);
    expect(q.lease()).toBeUndefined();
    c.advance(20);
    expect(q.lease().id).toBe(job.id);
    q.fail(job.id, new Error('boom'));
    expect(q.get(job.id).runAt - c.now()).toBe(40);
  });

  it('supports delayed jobs', () => {
    const c = clock();
    const q = new JobQueue({ now: c.now });
    q.enqueue('a', 1, { delayMs: 50 });
    expect(q.lease()).toBeUndefined();
    c.advance(50);
    expect(q.lease()).toBeDefined();
  });
});
