import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { closeDb, hasDb, owner, resetDb, staff } from '@/test/db';
import { AuditLog } from '../admin/audit.model';
import { Category } from './model';
import { createProduct, deactivateProduct, deleteProductPermanently, listProducts, listProductsAdmin, updateProduct } from './service';

const d = hasDb ? describe : describe.skip;

d('catalog listing (integration)', () => {
  beforeAll(async () => {
    await resetDb();
    const cat = String((await Category.findOne({ slug: 'earrings' }))!._id);
    const mk = (title: string, price: number, extra: object = {}) =>
      createProduct({ title, categoryId: cat, price, weightGrams: 5, variants: [{ stock: 3 }], ...extra }, owner);
    await mk('Cheap Studs', 20000);
    await mk('Mid Hoops', 50000, { isAntiTarnish: true, tags: ['hoops'] });
    await mk('Pricey Jhumka', 150000);
    const hidden = await mk('Hidden Pair', 30000);
    await deactivateProduct(String(hidden._id), owner);
  });
  afterAll(closeDb);

  const titles = async (q: object) => (await listProducts({ category: 'earrings', ...q })).items.map((p) => p.title);

  it('lists only active products', async () => {
    const all = await titles({});
    expect(all).toHaveLength(3);
    expect(all).not.toContain('Hidden Pair');
  });
  it('filters by price range in paise (inclusive)', async () => {
    expect(await titles({ min: 20000, max: 50000, sort: 'price_asc' })).toEqual(['Cheap Studs', 'Mid Hoops']);
    expect(await titles({ min: 100000 })).toEqual(['Pricey Jhumka']);
    expect(await titles({ max: 10000 })).toEqual([]);
  });
  it('filters anti-tarnish only', async () => {
    expect(await titles({ antiTarnish: 'true' })).toEqual(['Mid Hoops']);
  });
  it('sorts by price both ways', async () => {
    expect(await titles({ sort: 'price_asc' })).toEqual(['Cheap Studs', 'Mid Hoops', 'Pricey Jhumka']);
    expect(await titles({ sort: 'price_desc' })).toEqual(['Pricey Jhumka', 'Mid Hoops', 'Cheap Studs']);
  });
  it('searches by title, code and tag; unknown category is empty', async () => {
    expect((await listProducts({ q: 'hoops' })).total).toBe(1);
    const code = (await listProducts({ q: 'Cheap' })).items[0]!.code;
    expect((await listProducts({ q: code.toLowerCase() })).items[0]!.title).toBe('Cheap Studs');
    expect((await listProducts({ category: 'nope' })).total).toBe(0);
  });
  it('treats search text literally (no regex injection)', async () => {
    expect((await listProducts({ q: '.*' })).total).toBe(0);
  });


  it('a partial update leaves every omitted field untouched', async () => {
    const cat = String((await Category.findOne({ slug: 'earrings' }))!._id);
    const img = { publicId: 'lunara/a', url: 'https://res.cloudinary.com/demo/image/upload/a.jpg' };
    const p = await createProduct({ title: 'Patch Me', categoryId: cat, price: 40000, weightGrams: 5, tags: ['x'], description: 'keep', images: [img], variants: [{ stock: 4 }] }, owner);
    await updateProduct(String(p._id), { isActive: false }, owner);
    const after = (await listProductsAdmin({ q: 'Patch Me' }, owner)).items[0]!;
    expect(after.isActive).toBe(false);
    expect(after.images).toHaveLength(1);
    expect(after.tags).toEqual(['x']);
    expect(after.description).toBe('keep');
    expect(after.variants[0]!.stock).toBe(4);
  });
  it('sets and clears a product video', async () => {
    const p = (await listProductsAdmin({ q: 'Patch Me' }, owner)).items[0]!;
    const vid = { publicId: 'lunara/v', url: 'https://res.cloudinary.com/demo/video/upload/v.mp4' };
    expect((await updateProduct(String(p._id), { video: vid }, owner)).video?.url).toBe(vid.url);
    expect((await updateProduct(String(p._id), { video: null }, owner)).video ?? null).toBeNull();
  });

  it('deletes a product for good, owner only, and keeps a copy in the audit log', async () => {
    const cat = String((await Category.findOne({ slug: 'earrings' }))!._id);
    const p = await createProduct({ title: 'Delete Me', categoryId: cat, price: 10000, weightGrams: 5, variants: [{ stock: 1 }] }, owner);
    await expect(deleteProductPermanently(String(p._id), staff)).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(deleteProductPermanently(String(p._id), undefined as never)).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    expect(await listProducts({ q: 'Delete Me' })).toMatchObject({ total: 1 });
    await deleteProductPermanently(String(p._id), owner);
    expect((await listProductsAdmin({ q: 'Delete Me' }, owner)).total).toBe(0);
    await expect(deleteProductPermanently(String(p._id), owner)).rejects.toMatchObject({ code: 'NOT_FOUND' });
    const audit = await AuditLog.findOne({ action: 'product.delete', entityId: p._id }).lean();
    expect(audit?.before).toMatchObject({ title: 'Delete Me' });
  });

  it('accepts a weight with decimals like 7.5 g and rejects zero', async () => {
    const cat = String((await Category.findOne({ slug: 'earrings' }))!._id);
    const p = await createProduct({ title: 'Light Studs', categoryId: cat, price: 9900, weightGrams: 7.5, variants: [{ stock: 2 }] }, owner);
    expect(p.weightGrams).toBe(7.5);
    await expect(createProduct({ title: 'No Weight', categoryId: cat, price: 9900, weightGrams: 0, variants: [{ stock: 2 }] }, owner)).rejects.toBeTruthy();
  });
});
