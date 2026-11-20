import { EventEmitter } from 'events';
import { Order } from '@shipyard/domain';

export interface OrderEvents {
  'order.created': (order: Order) => void;
  'order.cancelled': (order: Order) => void;
  'order.shipped': (order: Order) => void;
}

export const orderEvents = new EventEmitter();

export function emitOrderEvent<K extends keyof OrderEvents>(event: K, order: Order) {
  orderEvents.emit(event, order);
}
