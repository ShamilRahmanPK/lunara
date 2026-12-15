/** Money is stored as integer paise everywhere. Format only at the UI edge. */

export function isPaise(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

/** Rupees (may have up to 2 decimals) -> integer paise. */
export function rupeesToPaise(rupees: number): number {
  if (!Number.isFinite(rupees) || rupees < 0) throw new RangeError('Invalid rupee amount');
  return Math.round(Number((rupees * 100).toPrecision(12)));
}

export function paiseToRupees(paise: number): number {
  if (!isPaise(paise)) throw new RangeError('Paise must be a non-negative integer');
  return paise / 100;
}

/** 49900 -> "₹499", 49950 -> "₹499.50" (Indian digit grouping). */
export function formatPaise(paise: number): string {
  if (!isPaise(paise)) throw new RangeError('Paise must be a non-negative integer');
  const hasFraction = paise % 100 !== 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  })
    .format(paise / 100)
    .replace(/ /g, '');
}
