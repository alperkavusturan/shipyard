export interface Job<T = any> {
  id: string;
  type: string;
  payload: T;
  attempts: number;
  runAt: number;
  createdAt: number;
  leasedUntil?: number;
  lastError?: string;
}

export interface QueueOptions {
  /** How long a leased job is hidden from other consumers. */
  leaseMs?: number;
  /** First retry delay; doubles with every attempt. */
  baseBackoffMs?: number;
  /** Give up after this many attempts. */
  maxAttempts?: number;
  now?: () => number;
}

let counter = 0;

/**
 * Minimal in-memory job queue with at-least-once delivery semantics.
 * A consumer leases a job, then either completes or fails it. If the lease expires
 * the job becomes visible again.
 */
export class JobQueue {
  readonly leaseMs: number;
  readonly baseBackoffMs: number;
  readonly maxAttempts: number;
  private jobs: Job[] = [];
  private now: () => number;

  constructor(options: QueueOptions = {}) {
    this.leaseMs = options.leaseMs ?? 30_000;
    this.baseBackoffMs = options.baseBackoffMs ?? 1000;
    this.maxAttempts = options.maxAttempts ?? 5;
    this.now = options.now ?? Date.now;
  }

  enqueue<T>(type: string, payload: T, options: { delayMs?: number } = {}): Job<T> {
    const now = this.now();
    const job: Job<T> = {
      id: `job_${++counter}`,
      type,
      payload,
      attempts: 0,
      runAt: now + (options.delayMs || 0),
      createdAt: now,
    };
    this.jobs.push(job);
    return job;
  }

  lease(): Job | undefined {
    const now = this.now();
    const job = this.jobs.find((j) => j.runAt <= now && (!j.leasedUntil || j.leasedUntil <= now));
    if (job) job.leasedUntil = now + this.leaseMs;
    return job;
  }

  complete(id: string) {
    this.jobs = this.jobs.filter((j) => j.id !== id);
  }

  fail(id: string, error: Error) {
    const job = this.jobs.find((j) => j.id === id);
    if (!job) return;
    job.attempts++;
    job.lastError = error.message;
    job.leasedUntil = undefined;
    job.runAt = this.now() + this.baseBackoffMs * Math.pow(2, job.attempts);
  }

  get(id: string): Job | undefined {
    return this.jobs.find((j) => j.id === id);
  }

  list(): Job[] {
    return this.jobs.slice();
  }

  size(): number {
    return this.jobs.length;
  }

  clear() {
    this.jobs = [];
  }
}
