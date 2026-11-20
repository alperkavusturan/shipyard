import { Job, JobQueue } from './queue';

export type JobHandler = (payload: any, job: Job) => Promise<void>;

export interface WorkerOptions {
  pollIntervalMs?: number;
  concurrency?: number;
  onError?: (job: Job, error: Error) => void;
  onSuccess?: (job: Job) => void;
}

export class Worker {
  processed = 0;
  failed = 0;
  private handlers = new Map<string, JobHandler>();
  private timer?: NodeJS.Timeout;
  private inFlight = 0;

  constructor(private queue: JobQueue, private options: WorkerOptions = {}) {}

  register(type: string, handler: JobHandler): this {
    this.handlers.set(type, handler);
    return this;
  }

  start() {
    if (this.timer) return;
    this.timer = setInterval(() => this.tick(), this.options.pollIntervalMs ?? 50);
    this.timer.unref();
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
  }

  get running(): boolean {
    return this.timer !== undefined;
  }

  tick() {
    const concurrency = this.options.concurrency ?? 4;
    while (this.inFlight < concurrency) {
      const job = this.queue.lease();
      if (!job) return;
      this.run(job);
    }
  }

  private async run(job: Job) {
    this.inFlight++;
    try {
      const handler = this.handlers.get(job.type);
      if (!handler) throw new Error(`No handler registered for job type ${job.type}`);
      await handler(job.payload, job);
      this.queue.complete(job.id);
      this.processed++;
      if (this.options.onSuccess) this.options.onSuccess(job);
    } catch (err) {
      this.failed++;
      this.queue.fail(job.id, err);
      if (this.options.onError) this.options.onError(job, err);
    } finally {
      this.inFlight--;
    }
  }

  /** Resolves once the queue is empty and nothing is running. Mostly for tests and shutdown. */
  async drain(timeoutMs = 5000): Promise<void> {
    const deadline = Date.now() + timeoutMs;
    while (this.queue.size() > 0 || this.inFlight > 0) {
      if (Date.now() > deadline) throw new Error(`drain timed out with ${this.queue.size()} jobs left`);
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
  }
}
