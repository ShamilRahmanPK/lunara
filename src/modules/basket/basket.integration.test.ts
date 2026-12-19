import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { closeDb, hasDb, owner, resetDb } from '@/test/db';
import { Category, Product } from '../catalog/model';
import { createProduct, deactivateProduct } from '../catalog/service';
import { WhatsappClick } from '../whatsapp/clicks.model';
import { checkBasket, placeBasketOnWhatsapp } from './service';

const d = hasDb ? describe : describe.skip;

d('basket (integration)', () => {
  let a: { id: string; sku: string };
  let b: { id: string };
  beforeAll(async () => {
    await resetDb();
    const cat = String((await Category.findOne({ slug: 'earrings' }))!._id);
    const pa = await createProduct({ title: 'Basket Hoops', categoryId: cat, price: 49900, weightGrams: 5, variants: [{ size: 'S', stock: 3 }, { size: 'L', stock: 0 }] }, owner);
    const pb = await createProduct({ title: 'Basket Studs', categoryId: cat, price: 20000, weightGrams: 5, variants: [{ stock: 5 }] }, owner);
    a = { id: String(pa._id), sku: pa.variants[0]!.sku };
    b = { id: String(pb._id) };
  });
  afterAll(closeDb);

  it('reads price and stock from the database and totals only what is in stock', async () => {
    const r = await checkBasket({ items: [{ productId: a.id, sku: a.sku, qty: 2 }, { productId: b.id, qty: 1 }] });
    expect(r.ready).toBe(true);
    expect(r.total).toBe(2 * 49900 + 20000);
    expect(r.lines.map((l) => l.status)).toEqual(['ok', 'ok']);
  });

  it('flags quantity above stock, sold out options and removed products', async () => {
    const hoops = (await Product.findById(a.id).lean())!;
    const sold = hoops.variants[1]!.sku;
    const r = await checkBasket({ items: [{ productId: a.id, sku: a.sku, qty: 5 }, { productId: a.id, sku: sold, qty: 1 }, { productId: '64b7f0c2a1b2c3d4e5f60718', qty: 1 }] });
    expect(r.lines.map((l) => l.status)).toEqual(['short', 'soldout', 'gone']);
    expect(r.lines[0]).toMatchObject({ qty: 5, qtyOk: 3 });
    expect(r.total).toBe(3 * 49900);
    expect(r.ready).toBe(false);
  });

  it('refuses to build the WhatsApp link when anything is not available, and builds one message otherwise', async () => {
    await expect(placeBasketOnWhatsapp({ items: [{ productId: a.id, sku: a.sku, qty: 9 }] }, {}, 'https://shop.test')).rejects.toMatchObject({ code: 'CONFLICT' });
    const before = await WhatsappClick.countDocuments();
    const { url } = await placeBasketOnWhatsapp({ items: [{ productId: a.id, sku: a.sku, qty: 2 }, { productId: b.id, qty: 1 }] }, {}, 'https://shop.test/');
    const text = decodeURIComponent(url.split('text=')[1]!);
    expect(text).toContain('these 2 pieces');
    expect(text).toContain('2 x ₹499 = ₹998');
    expect(text).toContain('https://shop.test/p/');
    expect(text).toContain('Items total: ₹1,198');
    expect(await WhatsappClick.countDocuments()).toBe(before + 2);
  });

  it('treats a hidden product as gone', async () => {
    await deactivateProduct(b.id, owner);
    const r = await checkBasket({ items: [{ productId: b.id, qty: 1 }] });
    expect(r.lines[0]!.status).toBe('gone');
  });
});
