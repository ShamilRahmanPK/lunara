import { connectDb } from '@/lib/db';
import { AppError } from '@/lib/errors';
import { slugify, uniqueSlug } from '@/lib/slug';
import { type Actor, assertActor } from '../admin/actor';
import { writeAudit } from '../admin/audit.service';
import { generateProductCode } from './code';
import { Category, Product, type Variant } from './model';
import {
  adminProductQuery,
  categoryInput,
  categoryPatch,
  objectId,
  productInput,
  productListQuery,
  productPatch,
  type CategoryInput,
  type ProductListQuery,
} from './schemas';

export const PAGE_SIZE = 24;

/* ---------------- Categories ---------------- */

export async function createCategory(raw: unknown, actor: Actor) {
  assertActor(actor);
  const input: CategoryInput = categoryInput.parse(raw);
  await connectDb();
  if (await Category.exists({ codePrefix: input.codePrefix })) {
    throw new AppError('CONFLICT', `Code prefix ${input.codePrefix} is already used`);
  }
  const slug = await uniqueSlug(Category, input.name);
  const cat = await Category.create({ ...input, slug });
  await writeAudit({
    adminId: actor.adminId,
    action: 'category.create',
    entity: 'category',
    entityId: cat._id,
    after: cat.toObject(),
  });
  return cat.toObject();
}

export async function listCategoryTree() {
  await connectDb();
  const cats = await Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean();
  const byParent = new Map<string, typeof cats>();
  for (const c of cats) {
    const key = c.parentId ? String(c.parentId) : 'root';
    byParent.set(key, [...(byParent.get(key) ?? []), c]);
  }
  const build = (key: string): (typeof cats[number] & { children: unknown[] })[] =>
    (byParent.get(key) ?? []).map((c) => ({ ...c, children: build(String(c._id)) }));
  return build('root');
}

/* ---------------- Products ---------------- */

function makeVariants(code: string, inputs: { size?: string; color?: string; price?: number; stock: number }[]): Variant[] {
  if (inputs.length === 0) return [{ sku: `${code}-1`, stock: 0 }];
  return inputs.map((v, i) => {
    const part = slugify([v.size, v.color].filter(Boolean).join('-') || String(i + 1)).toUpperCase();
    return { ...v, sku: `${code}-${part}` };
  });
}

export async function createProduct(raw: unknown, actor: Actor) {
  assertActor(actor);
  const input = productInput.parse(raw);
  await connectDb();
  const category = await Category.findById(input.categoryId).lean();
  if (!category) throw new AppError('NOT_FOUND', 'Category not found');

  const code = await generateProductCode(category.codePrefix);
  const slug = await uniqueSlug(Product, input.title);
  const variants = makeVariants(code, input.variants);
  const skus = new Set(variants.map((v) => v.sku));
  if (skus.size !== variants.length) {
    throw new AppError('VALIDATION_ERROR', 'Two variants have the same size and colour');
  }

  const product = await Product.create({ ...input, code, slug, variants });
  await writeAudit({
    adminId: actor.adminId,
    action: 'product.create',
    entity: 'product',
    entityId: product._id,
    after: { code, price: product.price, variants: product.variants },
  });
  return product.toObject();
}

export async function updateProduct(id: string, raw: unknown, actor: Actor) {
  assertActor(actor);
  const patch = productPatch.parse(raw);
  await connectDb();
  const before = await Product.findById(objectId.parse(id));
  if (!before) throw new AppError('NOT_FOUND', 'Product not found');

  const { variants: variantPatch, ...rest } = patch;
  const update: Record<string, unknown> = { ...rest };

  if (variantPatch) {
    // keep existing SKUs for variants whose size/colour match; generate for new ones
    const nextVariants = variantPatch.map((v, i) => {
      const existing = before.variants.find((e) => e.size === v.size && e.color === v.color);
      const part = slugify([v.size, v.color].filter(Boolean).join('-') || String(i + 1)).toUpperCase();
      return { ...v, sku: existing?.sku ?? `${before.code}-${part}` };
    });
    update.variants = nextVariants;
    if (nextVariants.length === 0) throw new AppError('VALIDATION_ERROR', 'At least one variant is required');
  }

  const beforeSnap = { price: before.price, compareAtPrice: before.compareAtPrice, variants: before.variants.map((v) => ({ ...v })) };
  before.set(update);
  await before.save();
  await writeAudit({
    adminId: actor.adminId,
    action: 'product.update',
    entity: 'product',
    entityId: before._id,
    before: beforeSnap,
    after: { price: before.price, compareAtPrice: before.compareAtPrice, variants: before.variants },
  });
  return before.toObject();
}

export async function deactivateProduct(id: string, actor: Actor) {
  assertActor(actor);
  await connectDb();
  const p = await Product.findByIdAndUpdate(objectId.parse(id), { isActive: false }, { returnDocument: 'after' });
  if (!p) throw new AppError('NOT_FOUND', 'Product not found');
  await writeAudit({ adminId: actor.adminId, action: 'product.deactivate', entity: 'product', entityId: p._id });
  return p.toObject();
}

/**
 * Permanently removes a product. Owner only. Orders already logged keep their own copy of the title, code and price,
 * so history stays intact; photos stay in Cloudinary. The full record is kept in the audit log.
 */
export async function deleteProductPermanently(id: string, actor: Actor) {
  assertActor(actor);
  if (actor.role !== 'owner') throw new AppError('FORBIDDEN', 'Only the owner can delete a product for good. You can hide it instead.');
  await connectDb();
  const p = await Product.findByIdAndDelete(objectId.parse(id));
  if (!p) throw new AppError('NOT_FOUND', 'Product not found');
  await writeAudit({ adminId: actor.adminId, action: 'product.delete', entity: 'product', entityId: p._id, before: JSON.parse(JSON.stringify(p.toObject())) });
  return { ok: true, code: p.code, title: p.title };
}

/* ---------------- Public reads ---------------- */

export async function getProductBySlug(slug: string) {
  await connectDb();
  return Product.findOne({ slug, isActive: true }).lean();
}

export async function listProducts(rawQuery: unknown) {
  const q: ProductListQuery = productListQuery.parse(rawQuery);
  await connectDb();
  const filter: Record<string, unknown> = { isActive: true };
  if (q.category) {
    const cat = await Category.findOne({ slug: q.category }).lean();
    if (!cat) return { items: [], total: 0, page: q.page, pageSize: PAGE_SIZE };
    filter.categoryId = cat._id;
  }
  if (q.antiTarnish) filter.isAntiTarnish = q.antiTarnish === 'true';
  if (q.min !== undefined || q.max !== undefined) {
    filter.price = { ...(q.min !== undefined && { $gte: q.min }), ...(q.max !== undefined && { $lte: q.max }) };
  }
  if (q.q) {
    const escaped = q.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { title: { $regex: escaped, $options: 'i' } },
      { code: { $regex: escaped, $options: 'i' } },
      { tags: q.q.toLowerCase() },
    ];
  }
  const sort = {
    new: { createdAt: -1 },
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    popular: { soldCount: -1, createdAt: -1 },
  }[q.sort] as Record<string, 1 | -1>;

  const [items, total] = await Promise.all([
    Product.find(filter).sort(sort).skip((q.page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
    Product.countDocuments(filter),
  ]);
  return { items, total, page: q.page, pageSize: PAGE_SIZE };
}

export async function getCategoryBySlug(slug: string) {
  await connectDb();
  return Category.findOne({ slug, isActive: true }).lean();
}

export async function listCategories() {
  await connectDb();
  return Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean();
}

/* ---------------- Admin reads / category edit ---------------- */

export async function listProductsAdmin(rawQuery: unknown, actor: Actor) {
  assertActor(actor);
  const q = adminProductQuery.parse(rawQuery);
  await connectDb();
  const filter: Record<string, unknown> = {};
  if (q.q) {
    const escaped = q.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [{ title: { $regex: escaped, $options: 'i' } }, { code: { $regex: escaped, $options: 'i' } }];
  }
  const [items, total] = await Promise.all([
    Product.find(filter).sort({ createdAt: -1 }).skip((q.page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
    Product.countDocuments(filter),
  ]);
  return { items, total, page: q.page, pageSize: PAGE_SIZE };
}

export async function getProductAdmin(id: string, actor: Actor) {
  assertActor(actor);
  await connectDb();
  const p = await Product.findById(objectId.parse(id)).lean();
  if (!p) throw new AppError('NOT_FOUND', 'Product not found');
  return p;
}

export async function listCategoriesAdmin(actor: Actor) {
  assertActor(actor);
  await connectDb();
  return Category.find().sort({ sortOrder: 1, name: 1 }).lean();
}

export async function updateCategory(id: string, raw: unknown, actor: Actor) {
  assertActor(actor);
  const patch = categoryPatch.parse(raw);
  await connectDb();
  const cat = await Category.findById(objectId.parse(id));
  if (!cat) throw new AppError('NOT_FOUND', 'Category not found');
  const before = cat.toObject();
  cat.set(patch); // slug and codePrefix never change: product codes depend on them
  await cat.save();
  await writeAudit({ adminId: actor.adminId, action: 'category.update', entity: 'category', entityId: cat._id, before, after: cat.toObject() });
  return cat.toObject();
}

/* ---------------- Storefront helpers ---------------- */

export async function getCategoryById(id: string) {
  await connectDb();
  return Category.findOne({ _id: objectId.parse(id), isActive: true }).lean();
}

/** Active categories, each with a cover photo (its own image, else its best-selling product's) and piece count. */
export async function listCategoriesWithCover() {
  await connectDb();
  const cats = await Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean();
  return Promise.all(
    cats.map(async (c) => {
      const [p, count] = await Promise.all([
        Product.findOne({ categoryId: c._id, isActive: true, 'images.0': { $exists: true } }).sort({ isFeatured: -1, soldCount: -1, createdAt: -1 }).select('images').lean(),
        Product.countDocuments({ categoryId: c._id, isActive: true }),
      ]);
      return { id: String(c._id), slug: c.slug, name: c.name, image: c.image?.url ?? p?.images[0]?.url, count };
    }),
  );
}

export async function listRelated(productId: string, categoryId: string, limit = 4) {
  await connectDb();
  return Product.find({ categoryId, isActive: true, _id: { $ne: productId } }).sort({ soldCount: -1, createdAt: -1 }).limit(limit).lean();
}
