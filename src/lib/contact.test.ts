import { describe, expect, it } from 'vitest';
import { contactNumbers } from './contact';

describe('contactNumbers', () => {
  it('returns only WhatsApp when there is no separate calling number', () => {
    expect(contactNumbers('+919876543210')).toEqual({ whatsapp: '98765 43210' });
    expect(contactNumbers('+919876543210', '')).toEqual({ whatsapp: '98765 43210' });
  });
  it('ignores a calling number that is the same number, however it is typed', () => {
    expect(contactNumbers('+919876543210', '098765 43210')).toEqual({ whatsapp: '98765 43210' });
    expect(contactNumbers('+919876543210', '+91 98765 43210')).toEqual({ whatsapp: '98765 43210' });
  });
  it('adds a different calling number, and ignores junk', () => {
    expect(contactNumbers('+919876543210', '0484 2345678')).toEqual({ whatsapp: '98765 43210', call: '0484 234 5678' });
    expect(contactNumbers('+919876543210', 'abc')).toEqual({ whatsapp: '98765 43210' });
  });
});
