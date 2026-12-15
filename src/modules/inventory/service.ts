import type { ClientSession } from 'mongoose';
import { connectDb } from '@/lib/db';
import { AppError } from '@/lib/errors';
import { type Actor, assertActor } from '../admin/actor';
import { writeAudit } from '../admin/audit.service';
import { Product } from '../catalog/model';

export type StockLine = { sku: string; qty: number };

/**
 * Atomically decrement stock for each line (`stock >= qty` condition) inside the caller's transaction.
 * Returns SKUs that were short. With `force`, short SKUs are floored at 0 and returned as `flagged`.
 * Without `force`, any shortage throws INSUFFICIENT_STOCK (the transaction then aborts).
 */
export async function decrementStock(
  lines: StockLine[],
  session: ClientSession,
  opts: { force?: boolean } = {},
): Promise<{ flagged: string[] }> {
  const short: string[] = [];
  for (const { sku, qty } of lines) {
    const res = await Product.updateOne(
      { variants: { $elemMatch: { sku, stock: { $gte: qty } } } },
      { $inc: { 'variants.$.stock': -qty } },
      { session },
    );
    if (res.modifiedCount === 1) continue;
    short.push(sku);
    if (opts.force) {
      await Product.updateOne(
        { 'variants.sku': sku },
        [
          {
            $set: {
              variants: {
                $map: {
                  input: '$variants',
                  as: 'v',
                  in: {
                    $cond: [
                      { $eq: ['$$v.sku', sku] },
                      { $mergeObjects: ['$$v', { stock: { $max: [0, { $subtract: ['$$v.stock', qty] }] } }] },
                      '$$v',
                    ],
                  },
                },
              },
            },
          },
        ],
        { session, updatePipeline: true },
      );
    }
  }
  if (short.length && !opts.force) {
    throw new AppError('INSUFFICIENT_STOCK', `Not enough stock for: ${short.join(', ')}`, { skus: short });
  }
  return { flagged: short };
}

export async function restoreStock(lines: StockLine[], session: ClientSession): Promise<void> {
  for (const { sku, qty } of lines) {
    await Product.updateOne({ 'variants.sku': sku }, { $inc: { 'variants.$.stock': qty } }, { session });
  }
}

/** Admin sets absolute stock for one variant. Audited. */
export async function setStock(sku: string, stock: number, actor: Actor) {
  assertActor(actor);
  if (!Number.isInteger(stock) || stock < 0) throw new AppError('VALIDATION_ERROR', 'Stock must be a whole number ≥ 0');
  await connectDb();
  const product = await Product.findOne({ 'variants.sku': sku });
  if (!product) throw new AppError('NOT_FOUND', 'SKU not found');
  const variant = product.variants.find((v) => v.sku === sku)!;
  const before = variant.stock;
  variant.stock = stock;
  await product.save();
  await writeAudit({
    adminId: actor.adminId,
    action: 'stock.set',
    entity: 'product',
    entityId: product._id,
    before: { sku, stock: before },
    after: { sku, stock },
  });
  return { sku, before, after: stock };
}

export async function listLowStock(threshold: number) {
  await connectDb();
  const products = await Product.find({ isActive: true, 'variants.stock': { $lte: threshold } }).lean();
  return products.flatMap((p) =>
    p.variants
      .filter((v) => v.stock <= threshold)
      .map((v) => ({ productId: p._id, title: p.title, code: p.code, sku: v.sku, stock: v.stock })),
  );
}
