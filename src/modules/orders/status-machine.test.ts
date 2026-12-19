import { describe, expect, it } from 'vitest';
import { canTransition, ORDER_STATUSES, TRANSITIONS, type OrderStatus } from './status-machine';

const ALLOWED: [OrderStatus, OrderStatus][] = [
  ['pending_payment', 'confirmed'],
  ['pending_payment', 'cancelled'],
  ['confirmed', 'packed'],
  ['confirmed', 'cancelled'],
  ['packed', 'shipped'],
  ['packed', 'confirmed'],
  ['packed', 'cancelled'],
  ['shipped', 'out_for_delivery'],
  ['shipped', 'delivered'],
  ['shipped', 'returned'],
  ['out_for_delivery', 'delivered'],
  ['out_for_delivery', 'returned'],
  ['delivered', 'returned'],
];

describe('status machine', () => {
  it.each(ALLOWED)('allows %s -> %s', (from, to) => {
    expect(canTransition(from, to)).toBe(true);
  });

  it('blocks every other transition', () => {
    for (const from of ORDER_STATUSES) {
      for (const to of ORDER_STATUSES) {
        const allowed = ALLOWED.some(([f, t]) => f === from && t === to);
        expect(canTransition(from, to), `${from} -> ${to}`).toBe(allowed);
      }
    }
  });

  it('treats cancelled and returned as terminal', () => {
    expect(TRANSITIONS.cancelled).toEqual([]);
    expect(TRANSITIONS.returned).toEqual([]);
  });
});
