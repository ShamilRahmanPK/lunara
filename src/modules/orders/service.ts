import mongoose, { type Types } from 'mongoose';
import { connectDb } from '@/lib/db';
import { AppError } from '@/lib/errors';
import { type Actor, assertActor } from '../admin/actor';
import { writeAudit } from '../admin/audit.service';
import { Product } from '../catalog/model';
import { getSettings } from '../cms/service';
import { decrementStock, restoreStock } from '../inventory/service';
import { variantLabel } from '../whatsapp/link';
import { Order, type OrderDoc } from './model';
import { nextOrderNumber } from './number';
import { manualOrderInput, orderDetailsPatch, orderListQuery, statusChangeInput } from './schemas';
import { objectId } from '../catalog/schemas';
import { canTransition, type OrderStatus } from './status-machine';
import { computeShippingFee, computeTotals } from './totals';

type ChangeOpts = {
  by: 'admin' | 'system' | 'webhook';
  adminId?: Types.ObjectId | string;
  note?: string;
  trackingNumber?: string;
  restock?: boolean;
};

const lines = (o: Pick<OrderDoc, 'items'>) => o.items.map((i) => ({ sku: i.sku, qty: i.qty }));
/** What goes back on the shelf: everything that was taken, not the pieces we never had. */
const restoreLines = (o: Pick<OrderDoc, 'items'>) => o.items.map((i) => ({ sku: i.sku, qty: i.qty - (i.stockShort ?? 0) })).filter((l) => l.qty > 0);

/**
 * The ONLY place an order's `status` is changed.
 * Transactional: status, stock, soldCount, history and audit all commit together.
 */
export async function changeStatus(orderId: string, to: OrderStatus, opts: ChangeOpts) {
  if (opts.by === 'admin' && !opts.adminId) throw new AppError('UNAUTHORIZED', 'Admin required');
  await connectDb();
  const session = await mongoose.startSession();
  try {
    let result!: OrderDoc & { _id: Types.ObjectId };
    await session.withTransaction(async () => {
      const order = await Order.findById(orderId).session(session);
      if (!order) throw new AppError('NOT_FOUND', 'Order not found');
      const from = order.status;
      if (!canTransition(from, to)) {
        throw new AppError('INVALID_TRANSITION', `Cannot move order from ${from} to ${to}`);
      }

      // Stock
      if (to === 'confirmed' && from === 'pending_payment') {
        await decrementStock(lines(order), session);
      }
      const restoring =
        (to === 'cancelled' && (from === 'confirmed' || from === 'packed')) || to === 'returned';
      if (restoring && opts.restock !== false) {
        await restoreStock(restoreLines(order), session);
      }

      // Side fields
      if (to === 'shipped') {
        const tracking = opts.trackingNumber ?? order.shipping?.trackingNumber;
        if (!tracking) throw new AppError('VALIDATION_ERROR', 'A tracking number is required to mark as shipped');
        order.set('shipping.trackingNumber', tracking);
        order.set('shipping.carrier', order.shipping?.carrier ?? 'india_post');
        order.set('shipping.postedAt', new Date());
      }
      if (to === 'delivered') {
        order.set('shipping.deliveredAt', new Date());
        for (const i of order.items) {
          await Product.updateOne({ _id: i.productId }, { $inc: { soldCount: i.qty } }, { session });
        }
      }
      if (to === 'returned' && order.statusHistory.some((h) => h.status === 'delivered')) {
        // only undo soldCount if it was counted (i.e. the order had been delivered)
        for (const i of order.items) {
          await Product.updateOne({ _id: i.productId }, { $inc: { soldCount: -i.qty } }, { session });
        }
      }

      order.status = to;
      order.statusHistory.push({
        status: to,
        at: new Date(),
        by: opts.by,
        adminId: opts.adminId as Types.ObjectId | undefined,
        note: opts.note,
      });
      await order.save({ session });
      await writeAudit(
        {
          adminId: opts.adminId,
          action: 'order.status',
          entity: 'order',
          entityId: order._id,
          before: { status: from },
          after: { status: to, note: opts.note, restock: opts.restock },
        },
        session,
      );
      result = order.toObject();
    });
    return result;
  } finally {
    await session.endSession();
  }
}

/** Admin-facing wrapper: validates input and re-checks the admin. */
export async function changeOrderStatusAsAdmin(orderId: string, raw: unknown, actor: Actor) {
  assertActor(actor);
  const input = statusChangeInput.parse(raw);
  return changeStatus(orderId, input.to, {
    by: 'admin',
    adminId: actor.adminId,
    note: input.note,
    trackingNumber: input.trackingNumber,
    restock: input.restock,
  });
}

/** Phase 1: owner logs an order after receiving payment on WhatsApp. Created as `confirmed`. */
export async function createManualOrder(raw: unknown, actor: Actor) {
  assertActor(actor);
  const input = manualOrderInput.parse(raw);
  if (input.force && actor.role !== 'owner') {
    throw new AppError('FORBIDDEN', 'Only the owner can force an order through with low stock');
  }
  await connectDb();
  const settings = await getSettings();

  // Snapshot titles/prices from the DB (never from the client)
  const skus = input.items.map((i) => i.sku);
  if (new Set(skus).size !== skus.length) throw new AppError('VALIDATION_ERROR', 'Duplicate SKU in items');
  const products = await Product.find({ 'variants.sku': { $in: skus }, isActive: true }).lean();

  const items: OrderDoc['items'] = [];
  const shortSkus: { sku: string; available: number; wanted: number }[] = [];
  for (const line of input.items) {
    const product = products.find((p) => p.variants.some((v) => v.sku === line.sku));
    const variant = product?.variants.find((v) => v.sku === line.sku);
    if (!product || !variant) throw new AppError('NOT_FOUND', `SKU ${line.sku} not found`);
    if (line.priceOverride !== undefined && !input.notes) {
      throw new AppError('VALIDATION_ERROR', 'Add a note explaining the price change');
    }
    if (variant.stock < line.qty) shortSkus.push({ sku: line.sku, available: variant.stock, wanted: line.qty });
    items.push({
      productId: product._id,
      sku: line.sku,
      code: product.code,
      title: product.title,
      image: product.images[0]?.url,
      variantLabel: variantLabel(variant) || undefined,
      price: line.priceOverride ?? variant.price ?? product.price,
      qty: line.qty,
    });
  }
  if (shortSkus.length && !input.force) {
    throw new AppError('INSUFFICIENT_STOCK', `Not enough stock for: ${shortSkus.map((s) => s.sku).join(', ')}`, { skus: shortSkus });
  }

  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const totals = computeTotals(items, {
    shippingFee: input.shippingFee ?? computeShippingFee(subtotal, settings),
    discount: input.discount,
  });
  const orderNumber = await nextOrderNumber(); // outside the transaction: gaps are fine, conflicts are not
  const now = new Date();

  const session = await mongoose.startSession();
  try {
    let created!: OrderDoc & { _id: Types.ObjectId };
    await session.withTransaction(async () => {
      const { flagged, shortBy } = await decrementStock(lines({ items }), session, { force: input.force });
      for (const it of items) if (shortBy[it.sku]) it.stockShort = shortBy[it.sku];
      const [order] = await Order.create(
        [
          {
            orderNumber,
            source: 'whatsapp',
            customer: input.customer,
            address: { ...input.address, country: 'IN' },
            items,
            ...totals,
            paymentMethod: input.paymentMethod,
            payment: { provider: 'manual', status: 'paid', reference: input.paymentReference, paidAt: now },
            status: 'confirmed',
            statusHistory: [{ status: 'confirmed', at: now, by: 'admin', adminId: actor.adminId }],
            notes: input.notes,
            stockFlags: flagged,
          },
        ],
        { session },
      );
      await writeAudit(
        {
          adminId: actor.adminId,
          action: 'order.create',
          entity: 'order',
          entityId: order!._id,
          after: { orderNumber, total: totals.total, items: items.map((i) => ({ sku: i.sku, qty: i.qty, price: i.price })), forced: flagged },
        },
        session,
      );
      created = order!.toObject();
    });
    return created;
  } finally {
    await session.endSession();
  }
}

/* ---------------- Admin reads / details ---------------- */

export const ORDERS_PAGE_SIZE = 20;

export async function listOrders(rawQuery: unknown, actor: Actor) {
  assertActor(actor);
  const q = orderListQuery.parse(rawQuery);
  await connectDb();
  const filter: Record<string, unknown> = {};
  if (q.status) filter.status = q.status;
  if (q.q) {
    const esc = q.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const digits = q.q.replace(/\D/g, '');
    filter.$or = [
      { orderNumber: { $regex: esc, $options: 'i' } },
      { 'customer.name': { $regex: esc, $options: 'i' } },
      { 'shipping.trackingNumber': { $regex: esc, $options: 'i' } },
      ...(digits.length >= 4 ? [{ 'customer.phone': { $regex: digits } }] : []),
    ];
  }
  const [items, total, grouped] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((q.page - 1) * ORDERS_PAGE_SIZE).limit(ORDERS_PAGE_SIZE).lean(),
    Order.countDocuments(filter),
    Order.aggregate<{ _id: OrderStatus; n: number }>([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
  ]);
  const counts = Object.fromEntries(grouped.map((g) => [g._id, g.n])) as Partial<Record<OrderStatus, number>>;
  return { items, total, page: q.page, pageSize: ORDERS_PAGE_SIZE, counts };
}

export async function getOrderAdmin(id: string, actor: Actor) {
  assertActor(actor);
  await connectDb();
  const o = await Order.findById(objectId.parse(id)).lean();
  if (!o) throw new AppError('NOT_FOUND', 'Order not found');
  return o;
}

/** Address, notes and tracking details. Status is NOT editable here (use changeStatus). */
export async function updateOrderDetails(id: string, raw: unknown, actor: Actor) {
  assertActor(actor);
  const patch = orderDetailsPatch.parse(raw);
  await connectDb();
  const order = await Order.findById(objectId.parse(id));
  if (!order) throw new AppError('NOT_FOUND', 'Order not found');
  const before = { address: order.address, notes: order.notes, shipping: order.shipping };
  if (patch.address) order.set('address', { ...patch.address, country: 'IN' });
  if (patch.notes !== undefined) order.notes = patch.notes;
  for (const [k, v] of Object.entries(patch.shipping ?? {})) order.set(`shipping.${k}`, v || undefined);
  await order.save();
  await writeAudit({
    adminId: actor.adminId,
    action: 'order.update',
    entity: 'order',
    entityId: order._id,
    before: JSON.parse(JSON.stringify(before)),
    after: JSON.parse(JSON.stringify({ address: order.address, notes: order.notes, shipping: order.shipping })),
  });
  return order.toObject();
}
