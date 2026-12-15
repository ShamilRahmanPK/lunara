export type Totals = { subtotal: number; discount: number; shippingFee: number; codFee: number; total: number };

export function computeShippingFee(
  subtotal: number,
  settings: { shippingFee: number; freeShippingAbove?: number },
): number {
  if (settings.freeShippingAbove !== undefined && subtotal >= settings.freeShippingAbove) return 0;
  return settings.shippingFee;
}

export function computeTotals(
  lines: { price: number; qty: number }[],
  opts: { shippingFee: number; discount?: number; codFee?: number },
): Totals {
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const discount = Math.min(opts.discount ?? 0, subtotal);
  const codFee = opts.codFee ?? 0;
  return { subtotal, discount, shippingFee: opts.shippingFee, codFee, total: subtotal - discount + opts.shippingFee + codFee };
}
