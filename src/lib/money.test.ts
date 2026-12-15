import { describe, expect, it } from 'vitest';
import { formatPaise, isPaise, paiseToRupees, rupeesToPaise } from './money';

describe('money', () => {
  it('formats whole rupees without decimals', () => {
    expect(formatPaise(49900)).toBe('₹499');
    expect(formatPaise(0)).toBe('₹0');
  });
  it('formats fractions with two decimals', () => {
    expect(formatPaise(49950)).toBe('₹499.50');
  });
  it('uses Indian digit grouping', () => {
    expect(formatPaise(123456700)).toBe('₹12,34,567');
  });
  it('converts rupees to paise without float drift', () => {
    expect(rupeesToPaise(499)).toBe(49900);
    expect(rupeesToPaise(19.99)).toBe(1999);
    expect(rupeesToPaise(1.005)).toBe(101);
  });
  it('converts paise to rupees', () => {
    expect(paiseToRupees(49900)).toBe(499);
  });
  it('rejects invalid values', () => {
    expect(isPaise(10.5)).toBe(false);
    expect(isPaise(-1)).toBe(false);
    expect(() => formatPaise(10.5)).toThrow();
    expect(() => rupeesToPaise(-5)).toThrow();
    expect(() => rupeesToPaise(NaN)).toThrow();
  });
});
