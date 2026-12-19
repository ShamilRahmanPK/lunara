import { parsePhoneNumberFromString } from 'libphonenumber-js';

/**
 * Normalise a phone number to E.164 (e.g. "+919876543210").
 * Numbers without a country code are treated as Indian. Returns null if invalid.
 */
export function normalizePhone(input: string, defaultCountry: 'IN' = 'IN'): string | null {
  const cleaned = input.trim();
  if (!cleaned) return null;
  const parsed = parsePhoneNumberFromString(cleaned, defaultCountry);
  if (!parsed || !parsed.isValid()) return null;
  return parsed.number;
}

/** Same as normalizePhone but throws on invalid input. */
export function requirePhone(input: string): string {
  const phone = normalizePhone(input);
  if (!phone) throw new RangeError('Invalid phone number');
  return phone;
}

/** "+919876543210" -> "919876543210" (the form wa.me wants). */
export function toWaDigits(e164: string): string {
  return e164.replace(/^\+/, '');
}

/** For printing: "+919876543210" -> "98765 43210", a landline keeps its area code "0484 234 5678", others "+971 50 123 4567". */
export function formatPhone(e164: string): string {
  const p = parsePhoneNumberFromString(e164);
  if (!p) return e164;
  return p.country === 'IN' ? p.formatNational().replace(/^0(?=[6-9])/, '') : p.formatInternational();
}
