import type { ProductDoc } from '@/modules/catalog/model';
import { variantLabel } from '@/modules/whatsapp/link';

type P = ProductDoc & { _id: unknown };

/** Plain, serialisable product shape for UI (no ObjectIds / Dates). */
export function toCard(p: P) {
  const stock = p.variants.reduce((s, v) => s + v.stock, 0);
  return {
    id: String(p._id),
    slug: p.slug,
    code: p.code,
    title: p.title,
    price: p.price,
    compareAtPrice: p.compareAtPrice,
    savePct: p.compareAtPrice && p.compareAtPrice > p.price ? Math.round((1 - p.price / p.compareAtPrice) * 100) : 0,
    image: p.images[0]?.url,
    image2: p.images[1]?.url,
    soldOut: stock === 0,
    left: stock > 0 && stock <= 3 ? stock : 0,
    isNew: p.isNewArrival,
    anti: p.isAntiTarnish,
  };
}
export type Card = ReturnType<typeof toCard>;

export function toVariants(p: P) {
  return p.variants.map((v) => ({
    sku: v.sku,
    label: variantLabel(v) || 'Default',
    price: v.price ?? p.price,
    stock: v.stock,
  }));
}
