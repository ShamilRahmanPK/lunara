import { describe, expect, it } from 'vitest';
import { computeShippingFee, computeTotals } from './totals';

describe('order totals', () => {
  it('sums lines, adds shipping', () => {
    const t = computeTotals([{ price: 49900, qty: 2 }, { price: 15000, qty: 1 }], { shippingFee: 6000 });
    expect(t).toEqual({ subtotal: 114800, discount: 0, shippingFee: 6000, codFee: 0, total: 120800 });
  });
  it('applies discount but never below zero subtotal', () => {
    expect(computeTotals([{ price: 10000, qty: 1 }], { shippingFee: 0, discount: 999999 }).total).toBe(0);
  });
  it('free shipping at/above threshold', () => {
    const s = { shippingFee: 6000, freeShippingAbove: 100000 };
    expect(computeShippingFee(99999, s)).toBe(6000);
    expect(computeShippingFee(100000, s)).toBe(0);
    expect(computeShippingFee(5000, { shippingFee: 6000 })).toBe(6000);
  });
});
