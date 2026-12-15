import { requireActor } from '@/lib/session';
import { listCategoriesAdmin } from '@/modules/catalog/service';
import { emptyProduct, ProductForm } from '@/components/admin/ProductForm';

export const dynamic = 'force-dynamic';

export default async function NewProductPage() {
  const cats = await listCategoriesAdmin(await requireActor());
  return (
    <>
      <h1 className="mb-4 font-display text-2xl">Add product</h1>
      <ProductForm initial={emptyProduct} categories={cats.filter((c) => c.isActive).map((c) => ({ id: String(c._id), name: c.name }))} />
    </>
  );
}
