import { formatPaise } from '@/lib/money';
import { toWaDigits } from '@/lib/phone';

export function renderTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (m, key: string) => (key in vars ? vars[key]! : m));
}

export function buildWaUrl(e164Number: string, message: string): string {
  return `https://wa.me/${toWaDigits(e164Number)}?text=${encodeURIComponent(message)}`;
}

export function variantLabel(v: { size?: string; color?: string }): string {
  return [v.size, v.color].filter(Boolean).join(', ');
}

/** Product order message. Price is passed in by the server from the DB, never from the client. */
export function buildProductMessage(
  template: string,
  p: { title: string; code: string; variantLabel?: string; pricePaise: number; url: string },
): string {
  return renderTemplate(template, {
    title: p.title,
    code: p.code,
    variant: p.variantLabel ? ` - ${p.variantLabel}` : '',
    price: formatPaise(p.pricePaise),
    url: p.url,
  });
}

export function buildProductWaUrl(
  settings: { whatsappNumber: string; whatsappMessageTemplate: string },
  p: Parameters<typeof buildProductMessage>[1],
): string {
  return buildWaUrl(settings.whatsappNumber, buildProductMessage(settings.whatsappMessageTemplate, p));
}

export function buildTrackingWaUrl(
  settings: { trackingMessageTemplate: string; trackingLink: string },
  o: { customerName: string; customerPhone: string; orderNumber: string; trackingNumber: string },
): string {
  const message = renderTemplate(settings.trackingMessageTemplate, {
    name: o.customerName,
    orderNumber: o.orderNumber,
    trackingNumber: o.trackingNumber,
    trackingLink: settings.trackingLink,
  });
  return buildWaUrl(o.customerPhone, message);
}

export function buildEnquiryWaUrl(whatsappNumber: string, message = "Hi Lunara, I have a question."): string {
  return buildWaUrl(whatsappNumber, message);
}

type BasketMessageLine = { title: string; code: string; variant: string; qty: number; unitPrice: number; url: string };

/** One message for a whole basket. Prices come from the server. */
export function buildBasketMessage(p: { lines: BasketMessageLine[]; totalPaise: number }): string {
  const items = p.lines
    .map((l, i) => `${i + 1}. ${l.title} (${l.code})${l.variant ? ` - ${l.variant}` : ''}\n   ${l.qty} x ${formatPaise(l.unitPrice)} = ${formatPaise(l.unitPrice * l.qty)}\n   ${l.url}`)
    .join('\n');
  return `Hi Lunara, I'd like to order ${p.lines.length === 1 ? 'this piece' : `these ${p.lines.length} pieces`}:\n${items}\n\nItems total: ${formatPaise(p.totalPaise)}\nPlease confirm they are in stock and the delivery charge.`;
}

export function buildBasketWaUrl(settings: { whatsappNumber: string }, p: Parameters<typeof buildBasketMessage>[0]): string {
  return buildWaUrl(settings.whatsappNumber, buildBasketMessage(p));
}
