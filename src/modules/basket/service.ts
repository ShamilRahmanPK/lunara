import { connectDb } from '@/lib/db';
import { AppError } from '@/lib/errors';
import { Product } from '../catalog/model';
import { getSettings } from '../cms/service';
import { WhatsappClick } from '../whatsapp/clicks.model';
import { buildBasketWaUrl, variantLabel } from '../whatsapp/link';
import type { BasketInput } from './schemas';

export type LineStatus = 'ok' | 'short' | 'soldout' | 'gone';

export type CheckedLine = {
  productId: string;
  sku?: string;
  slug?: string;
  title: string;
  code?: string;
  variant: string;
  image?: string;
  unitPrice: number; // paise, from the database
  stock: number;
  qty: number; // what the customer asked for
  qtyOk: number; // what can actually be ordered right now
  status: LineStatus;
};

export type CheckedBasket = { lines: CheckedLine[]; total: number; ready: boolean };

/** Reads current price and stock for every line from the database. Nothing from the client is trusted except ids and quantities. */
export async function checkBasket(input: BasketInput): Promise<CheckedBasket> {
  await connectDb();
  const ids = [...new Set(input.items.map((i) => i.productId))];
  const products = await Product.find({ _id: { $in: ids }, isActive: true }).lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const lines: CheckedLine[] = input.items.map((item) => {
    const p = byId.get(item.productId);
    const v = p && (item.sku ? p.variants.find((x) => x.sku === item.sku) : p.variants.length === 1 ? p.variants[0] : undefined);
    if (!p || !v) {
      return { productId: item.productId, sku: item.sku, title: 'No longer available', variant: '', unitPrice: 0, stock: 0, qty: item.qty, qtyOk: 0, status: 'gone' };
    }
    const qtyOk = Math.min(item.qty, v.stock);
    return {
      productId: item.productId,
      sku: v.sku,
      slug: p.slug,
      title: p.title,
      code: p.code,
      variant: variantLabel(v),
      image: p.images[0]?.url,
      unitPrice: v.price ?? p.price,
      stock: v.stock,
      qty: item.qty,
      qtyOk,
      status: v.stock === 0 ? 'soldout' : item.qty > v.stock ? 'short' : 'ok',
    };
  });

  return {
    lines,
    total: lines.reduce((s, l) => s + l.unitPrice * l.qtyOk, 0),
    ready: lines.length > 0 && lines.every((l) => l.status === 'ok'),
  };
}

/** Final server-side check, then logs the taps and returns the one wa.me link for the whole basket. */
export async function placeBasketOnWhatsapp(
  input: BasketInput,
  meta: { referrer?: string; userAgent?: string },
  siteUrl: string,
): Promise<{ url: string }> {
  const basket = await checkBasket(input);
  if (!basket.ready) throw new AppError('CONFLICT', 'Something in your basket changed. Please review it and try again.', basket);
  const settings = await getSettings();
  await WhatsappClick.insertMany(basket.lines.map((l) => ({ productId: l.productId, sku: l.sku, page: '/basket', ...meta })));
  const base = siteUrl.replace(/\/$/, '');
  const url = buildBasketWaUrl(settings, {
    lines: basket.lines.map((l) => ({ title: l.title, code: l.code ?? '', variant: l.variant, qty: l.qtyOk, unitPrice: l.unitPrice, url: `${base}/p/${l.slug}` })),
    totalPaise: basket.total,
  });
  return { url };
}
