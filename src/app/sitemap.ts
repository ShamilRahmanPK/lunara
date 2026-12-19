import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';
import { connectDb } from '@/lib/db';
import { Category, Product } from '@/modules/catalog/model';

// Built on request, not at deploy time, so a deploy never depends on the database being reachable at that moment.
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connectDb();
  const [cats, products] = await Promise.all([
    Category.find({ isActive: true }).select('slug updatedAt').lean(),
    Product.find({ isActive: true }).select('slug updatedAt').lean(),
  ]);
  const now = new Date();
  return [
    { url: siteUrl, lastModified: now, changeFrequency: 'daily', priority: 1 },
    ...['about', 'contact', 'shipping-returns', 'how-to-order', 'privacy', 'terms'].map((p) => ({ url: `${siteUrl}/${p}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.3 })),
    ...cats.map((c) => ({ url: `${siteUrl}/c/${c.slug}`, lastModified: c.updatedAt ?? now, changeFrequency: 'daily' as const, priority: 0.8 })),
    ...products.map((p) => ({ url: `${siteUrl}/p/${p.slug}`, lastModified: p.updatedAt ?? now, changeFrequency: 'weekly' as const, priority: 0.7 })),
  ];
}
