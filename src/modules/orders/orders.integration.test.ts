import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { closeDb, hasDb, owner, resetDb, staff } from '@/test/db';
import { AppError } from '@/lib/errors';
import { Category, Product } from '../catalog/model';
import { createProduct } from '../catalog/service';
import { AuditLog } from '../admin/audit.model';
import { setStock } from '../inventory/service';
import { Order } from './model';
import { salesReport } from './reports';
import { changeStatus, createManualOrder } from './service';

const d = hasDb ? describe : describe.skip;

const address = { name: 'Anu', phone: '9876500000', line1: '1 Main Rd', city: 'Kochi', state: 'Kerala', pincode: '682001' };
const orderInput = (sku: string, qty = 1, extra: object = {}) => ({
  customer: { name: 'Anu', phone: '98765 00000' },
  address,
  items: [{ sku, qty }],
  paymentMethod: 'upi_manual',
  paymentReference: 'UTR123',
  ...extra,
});

const stockOf = async (sku: string) =>
  (await Product.findOne({ 'variants.sku': sku }).lean())!.variants.find((v) => v.sku === sku)!.stock;

d('catalog + orders (integration)', () => {
  let sku: string;
  let productId: string;

  beforeAll(resetDb);
  afterAll(closeDb);
  beforeEach(async () => {
    await Order.deleteMany({});
    await Product.deleteMany({});
    await AuditLog.deleteMany({});
    const cat = (await Category.findOne({ slug: 'earrings' }))!;
    const p = await createProduct(
      { title: 'Gold Hoops', categoryId: String(cat._id), price: 49900, weightGrams: 10, variants: [{ size: 'M', stock: 3 }] },
      owner,
    );
    sku = p.variants[0]!.sku;
    productId = String(p._id);
  });

  it('generates sequential unique product codes and slugs', async () => {
    const cat = (await Category.findOne({ slug: 'earrings' }))!;
    const base = { categoryId: String(cat._id), price: 100, weightGrams: 5 };
    const a = await createProduct({ ...base, title: 'Gold Hoops' }, owner);
    const b = await createProduct({ ...base, title: 'Gold Hoops' }, owner);
    expect(a.code).toMatch(/^LN-E\d+$/);
    expect(Number(b.code.slice(4))).toBe(Number(a.code.slice(4)) + 1);
    expect(a.slug).not.toBe(b.slug);
    expect(a.variants).toHaveLength(1); // default variant
  });

  it('rejects admin calls without an actor', async () => {
    await expect(setStock(sku, 5, undefined as never)).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });

  it('createManualOrder snapshots DB price, computes totals, confirms, decrements stock', async () => {
    const o = await createManualOrder(orderInput(sku, 2), owner);
    expect(o.orderNumber).toMatch(/^LUN-\d+$/);
    expect(o.status).toBe('confirmed');
    expect(o.items[0]!.price).toBe(49900);
    expect(o.customer.phone).toBe('+919876500000');
    expect(o.subtotal).toBe(99800);
    expect(o.shippingFee).toBe(6000); // below free-shipping threshold
    expect(o.total).toBe(105800);
    expect(o.payment).toMatchObject({ provider: 'manual', status: 'paid', reference: 'UTR123' });
    expect(await stockOf(sku)).toBe(1);
  });

  it('returns INSUFFICIENT_STOCK with SKUs and changes nothing', async () => {
    const err = await createManualOrder(orderInput(sku, 5), owner).catch((e) => e);
    expect(err).toBeInstanceOf(AppError);
    expect(err.code).toBe('INSUFFICIENT_STOCK');
    expect(err.details.skus[0].sku).toBe(sku);
    expect(await stockOf(sku)).toBe(3);
    expect(await Order.countDocuments()).toBe(0);
  });

  it('force lets the owner through, floors stock at 0 and flags it; staff cannot force', async () => {
    await expect(createManualOrder(orderInput(sku, 5, { force: true }), staff)).rejects.toMatchObject({ code: 'FORBIDDEN' });
    const o = await createManualOrder(orderInput(sku, 5, { force: true }), owner);
    expect(await stockOf(sku)).toBe(0);
    expect(o.stockFlags).toEqual([sku]);
  });

  it('requires a note when overriding a price', async () => {
    const input = orderInput(sku, 1);
    input.items = [{ sku, qty: 1, priceOverride: 40000 } as never];
    await expect(createManualOrder(input, owner)).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    const ok = await createManualOrder({ ...input, notes: 'Regular customer discount' }, owner);
    expect(ok.items[0]!.price).toBe(40000);
  });

  it('runs the happy path: packed -> shipped (needs tracking) -> delivered, counting sales', async () => {
    const o = await createManualOrder(orderInput(sku, 2), owner);
    const id = String(o._id);
    const by = { by: 'admin' as const, adminId: owner.adminId };
    await changeStatus(id, 'packed', by);
    await expect(changeStatus(id, 'shipped', by)).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    const shipped = await changeStatus(id, 'shipped', { ...by, trackingNumber: 'EE123456789IN' });
    expect(shipped.shipping.trackingNumber).toBe('EE123456789IN');
    expect(shipped.shipping.postedAt).toBeInstanceOf(Date);
    const done = await changeStatus(id, 'delivered', by);
    expect(done.shipping.deliveredAt).toBeInstanceOf(Date);
    expect(done.statusHistory.map((h) => h.status)).toEqual(['confirmed', 'packed', 'shipped', 'delivered']);
    expect((await Product.findById(productId).lean())!.soldCount).toBe(2);
    expect(await AuditLog.countDocuments({ action: 'order.status' })).toBe(3);
  });

  it('blocks invalid transitions', async () => {
    const o = await createManualOrder(orderInput(sku, 1), owner);
    await expect(changeStatus(String(o._id), 'delivered', { by: 'admin', adminId: owner.adminId })).rejects.toMatchObject({
      code: 'INVALID_TRANSITION',
    });
  });

  it('cancel restores stock; terminal after that', async () => {
    const o = await createManualOrder(orderInput(sku, 2), owner);
    expect(await stockOf(sku)).toBe(1);
    await changeStatus(String(o._id), 'cancelled', { by: 'admin', adminId: owner.adminId });
    expect(await stockOf(sku)).toBe(3);
    await expect(changeStatus(String(o._id), 'confirmed', { by: 'admin', adminId: owner.adminId })).rejects.toMatchObject({
      code: 'INVALID_TRANSITION',
    });
  });

  it('return restores stock unless restock:false, and undoes soldCount only after delivery', async () => {
    const by = { by: 'admin' as const, adminId: owner.adminId };
    const a = await createManualOrder(orderInput(sku, 1), owner);
    for (const [s, x] of [['packed', {}], ['shipped', { trackingNumber: 'T1' }], ['delivered', {}]] as const) {
      await changeStatus(String(a._id), s, { ...by, ...x });
    }
    expect(await stockOf(sku)).toBe(2);
    await changeStatus(String(a._id), 'returned', { ...by, restock: false });
    expect(await stockOf(sku)).toBe(2); // damaged goods not restocked
    expect((await Product.findById(productId).lean())!.soldCount).toBe(0);

    const b = await createManualOrder(orderInput(sku, 1), owner);
    for (const [s, x] of [['packed', {}], ['shipped', { trackingNumber: 'T2' }]] as const) {
      await changeStatus(String(b._id), s, { ...by, ...x });
    }
    await changeStatus(String(b._id), 'returned', by);
    expect(await stockOf(sku)).toBe(2); // 1 left after order b, +1 restored
  });

  it('packed -> confirmed (undo) does not change stock', async () => {
    const o = await createManualOrder(orderInput(sku, 1), owner);
    await changeStatus(String(o._id), 'packed', { by: 'admin', adminId: owner.adminId });
    await changeStatus(String(o._id), 'confirmed', { by: 'admin', adminId: owner.adminId });
    expect(await stockOf(sku)).toBe(2);
  });

  it('pending_payment -> confirmed decrements stock (phase 2 path)', async () => {
    const o = await Order.create({
      orderNumber: 'LUN-TEST-1', source: 'website', customer: { name: 'A', phone: '+919876500000' },
      address: { ...address, phone: '+919876500000', country: 'IN' },
      items: [{ productId, sku, code: 'x', title: 'x', price: 100, qty: 2 }],
      subtotal: 200, discount: 0, shippingFee: 0, codFee: 0, total: 200,
      paymentMethod: 'razorpay', payment: { provider: 'razorpay', status: 'pending' },
      status: 'pending_payment', statusHistory: [],
    });
    await changeStatus(String(o._id), 'confirmed', { by: 'webhook' });
    expect(await stockOf(sku)).toBe(1);
  });

  it('concurrent orders cannot oversell the last unit', async () => {
    await setStock(sku, 1, owner);
    const results = await Promise.allSettled([
      createManualOrder(orderInput(sku, 1), owner),
      createManualOrder(orderInput(sku, 1), owner),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(await stockOf(sku)).toBe(0);
  });

  it('sales report counts only real sales, groups by status and sums per day', async () => {
    const a = await createManualOrder(orderInput(sku, 1), owner); // 49900 + 6000 shipping
    const b = await createManualOrder(orderInput(sku, 1), owner);
    await changeStatus(String(b._id), 'cancelled', { by: 'admin', adminId: owner.adminId });
    const r = await salesReport({}, owner);
    expect(r.orders).toBe(1);
    expect(r.revenue).toBe(a.total);
    expect(r.averageOrder).toBe(a.total);
    expect(r.byStatus.cancelled?.orders).toBe(1);
    expect(r.byStatus.confirmed?.orders).toBe(1);
    expect(r.topProducts[0]).toMatchObject({ code: a.items[0]!.code, qty: 1, revenue: 49900 });
    expect(r.daily.reduce((sum, d) => sum + d.revenue, 0)).toBe(r.revenue);
    await expect(salesReport({}, undefined as never)).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });

  it('cancelling a forced low-stock order puts back only what was really taken', async () => {
    const o = await createManualOrder(orderInput(sku, 5, { force: true }), owner); // only 3 in stock
    expect(await stockOf(sku)).toBe(0);
    expect(o.items[0]!.stockShort).toBe(2);
    await changeStatus(String(o._id), 'cancelled', { by: 'admin', adminId: owner.adminId });
    expect(await stockOf(sku)).toBe(3); // not 5
  });
  it('a packed order can be cancelled directly and its stock returns', async () => {
    const o = await createManualOrder(orderInput(sku, 2), owner);
    await changeStatus(String(o._id), 'packed', { by: 'admin', adminId: owner.adminId });
    await changeStatus(String(o._id), 'cancelled', { by: 'admin', adminId: owner.adminId });
    expect(await stockOf(sku)).toBe(3);
  });
});
