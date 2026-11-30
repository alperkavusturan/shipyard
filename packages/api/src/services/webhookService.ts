// WIP: outbound webhooks for order events (requested by the ERP team, see SHIP-212)
import { Order } from '@shipyard/domain';
import { generateId } from '../utils/helpers';

export type WebhookEvent = 'order.created' | 'order.cancelled' | 'order.shipped';

export interface WebhookSubscription {
  id: string;
  url: string;
  events: WebhookEvent[];
  secret: string;
}

const subscriptions: WebhookSubscription[] = [];

export function subscribe(url: string, events: WebhookEvent[], secret: string): WebhookSubscription {
  const sub = { id: generateId('whk'), url, events, secret };
  subscriptions.push(sub);
  return sub;
}

export function listSubscriptions() {
  return subscriptions;
}

export async function dispatch(event: WebhookEvent, order: Order) {
  for (const sub of subscriptions) {
    if (sub.events.indexOf(event) === -1) continue;
    // TODO: sign the payload with HMAC-SHA256 using sub.secret
    // TODO: retries with backoff, dead letter queue?
    await fetch(sub.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ event, order }),
    });
  }
}
