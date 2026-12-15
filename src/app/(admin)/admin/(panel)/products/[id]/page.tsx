import { notFound } from 'next/navigation';
import { requireActor } from '@/lib/session';
import { getProductAdmin, listCategoriesAdmin } from '@/modules/catalog/service';
import { ProductForm } from '@/components/admin/ProductForm';

export const dynamic = 'force-dynamic';

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireActor();
  const [p, cats] = await Promise.all([getProductAdmin((await params).id, actor).catch(() => null), listCategoriesAdmin(actor)]);
  if (!p) notFound();
  return (
    <>
      <h1 className="mb-4 font-display text-2xl">Edit product</h1>
      <ProductForm
        categories={cats.map((c) => ({ id: String(c._id), name: c.name }))}
        initial={{
          id: String(p._id),
          code: p.code,
          title: p.title,
          categoryId: String(p.categoryId),
          description: p.description,
          price: p.price,
          compareAtPrice: p.compareAtPrice,
          material: p.material ?? '',
          tags: p.tags.join(', '),
          weightGrams: p.weightGrams,
          images: p.images.map((i) => ({ publicId: i.publicId, url: i.url, alt: i.alt, width: i.width, height: i.height })),
          video: p.video?.url ? { publicId: p.video.publicId ?? '', url: p.video.url } : null,
          variants: p.variants.map((v) => ({ size: v.size, color: v.color, stock: v.stock })),
          isAntiTarnish: p.isAntiTarnish,
          isFeatured: p.isFeatured,
          isNewArrival: p.isNewArrival,
          isActive: p.isActive,
        }}
      />
    </>
  );
}
