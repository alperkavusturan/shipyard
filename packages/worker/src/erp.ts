export interface ErpOrderPayload {
  orderId: string;
  customerId: string;
  invoiceNumber?: string;
  total: number;
  lines: { sku: string; qty: number; unitPrice: number }[];
}

export interface ErpClient {
  /**
   * Creates a sales order in the ERP. The ERP supports an Idempotency-Key header:
   * requests with a key it has already seen return the original result.
   */
  createOrder(order: ErpOrderPayload, options?: { idempotencyKey?: string }): Promise<{ erpId: string }>;
}

export interface FakeErpOptions {
  minLatencyMs?: number;
  maxLatencyMs?: number;
  failureRate?: number;
  random?: () => number;
}

/** In-process stand-in for the ERP HTTP API, used in development and tests. */
export class FakeErpClient implements ErpClient {
  received: { erpId: string; order: ErpOrderPayload; idempotencyKey?: string }[] = [];
  private byKey = new Map<string, string>();

  constructor(public options: FakeErpOptions = {}) {}

  async createOrder(order: ErpOrderPayload, options: { idempotencyKey?: string } = {}) {
    const random = this.options.random || Math.random;
    const min = this.options.minLatencyMs || 0;
    const max = this.options.maxLatencyMs ?? min;
    const latency = min + random() * (max - min);
    if (latency > 0) await new Promise((resolve) => setTimeout(resolve, latency));

    if (this.options.failureRate && random() < this.options.failureRate) {
      throw new Error('ERP responded 503 Service Unavailable');
    }

    const key = options.idempotencyKey;
    if (key && this.byKey.has(key)) return { erpId: this.byKey.get(key) };

    const erpId = `ERP-${100000 + this.received.length + 1}`;
    this.received.push({ erpId, order, idempotencyKey: key });
    if (key) this.byKey.set(key, erpId);
    return { erpId };
  }

  ordersFor(orderId: string) {
    return this.received.filter((r) => r.order.orderId === orderId);
  }

  reset() {
    this.received = [];
    this.byKey.clear();
  }
}

export function erpSyncHandler(erp: ErpClient) {
  return async (payload: ErpOrderPayload): Promise<void> => {
    await erp.createOrder(payload);
  };
}
