import { describe, expect, it } from 'vitest';
import { normalizePhone, requirePhone, toWaDigits } from './phone';

describe('phone', () => {
  it('normalises 10-digit Indian numbers', () => {
    expect(normalizePhone('98765 43210')).toBe('+919876543210');
  });
  it('handles +91, 91 and 0 prefixes', () => {
    expect(normalizePhone('+91 98765-43210')).toBe('+919876543210');
    expect(normalizePhone('919876543210')).toBe('+919876543210');
    expect(normalizePhone('09876543210')).toBe('+919876543210');
  });
  it('returns null for invalid input', () => {
    expect(normalizePhone('12345')).toBeNull();
    expect(normalizePhone('')).toBeNull();
    expect(normalizePhone('abc')).toBeNull();
  });
  it('requirePhone throws on invalid', () => {
    expect(() => requirePhone('123')).toThrow();
  });
  it('strips + for wa.me', () => {
    expect(toWaDigits('+919876543210')).toBe('919876543210');
  });
});

import { formatPhone } from './phone';
describe('formatPhone', () => {
  it('prints Indian numbers without the country code and others in full', () => {
    expect(formatPhone('+919876543210')).toBe('98765 43210');
    expect(formatPhone('+971501234567')).toBe('+971 50 123 4567');
    expect(formatPhone('junk')).toBe('junk');
  });
});

describe('formatPhone landlines', () => {
  it('keeps the leading 0 of an Indian landline area code', () => {
    expect(formatPhone('+914842345678')).toBe('0484 234 5678');
  });
});
