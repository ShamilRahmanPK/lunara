import { requireActor } from '@/lib/session';
import { listCategoriesAdmin } from '@/modules/catalog/service';
import { CategoryManager } from '@/components/admin/CategoryManager';

export const dynamic = 'force-dynamic';

export default async function CategoriesPage() {
  const cats = await listCategoriesAdmin(await requireActor());
  return (
    <>
      <h1 className="mb-4 font-display text-2xl">Categories</h1>
      <CategoryManager items={cats.map((c) => ({ id: String(c._id), name: c.name, codePrefix: c.codePrefix, isActive: c.isActive, image: c.image?.url ? { publicId: c.image.publicId, url: c.image.url } : undefined }))} />
    </>
  );
}
