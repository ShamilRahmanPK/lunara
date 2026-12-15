import { connectDb } from '@/lib/db';
import { AppError } from '@/lib/errors';
import { Product } from '../catalog/model';
import { getSettings } from '../cms/service';
import { WhatsappClick } from './clicks.model';
import { buildProductWaUrl, variantLabel } from './link';

/** Logs a tap and returns the wa.me URL, built from current DB data. */
export async function logClickAndBuildUrl(
  input: { productId: string; sku?: string; page: string },
  meta: { referrer?: string; userAgent?: string },
  siteUrl: string,
): Promise<{ url: string }> {
  await connectDb();
  const [product, settings] = await Promise.all([
    Product.findOne({ _id: input.productId, isActive: true }).lean(),
    getSettings(),
  ]);
  if (!product) throw new AppError('NOT_FOUND', 'Product not found');
  const variant = input.sku ? product.variants.find((v) => v.sku === input.sku) : undefined;
  if (input.sku && !variant) throw new AppError('NOT_FOUND', 'Variant not found');

  await WhatsappClick.create({ productId: product._id, sku: input.sku, page: input.page, ...meta });

  const url = buildProductWaUrl(settings, {
    title: product.title,
    code: product.code,
    variantLabel: variant ? variantLabel(variant) : undefined,
    pricePaise: variant?.price ?? product.price,
    url: `${siteUrl.replace(/\/$/, '')}/p/${product.slug}`,
  });
  return { url };
}
