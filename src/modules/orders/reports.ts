import { z } from 'zod';
import { connectDb } from '@/lib/db';
import { istRange } from '@/lib/time';
import { type Actor, assertActor } from '../admin/actor';
import { WhatsappClick } from '../whatsapp/clicks.model';
import { Order } from './model';
import type { OrderStatus } from './status-machine';

/** Orders that count as sales: money received and the order not cancelled or returned. */
export const SALE_STATUSES: OrderStatus[] = ['confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered'];

const rangeQuery = z.object({ from: z.string().optional(), to: z.string().optional() });
const IST = 'Asia/Kolkata';

export async function salesReport(raw: unknown, actor: Actor) {
  assertActor(actor);
  const q = rangeQuery.parse(raw);
  const r = istRange(q.from, q.to);
  await connectDb();
  const inRange = { createdAt: { $gte: r.from, $lte: r.to } };
  const sales = { ...inRange, status: { $in: SALE_STATUSES } };

  const [byStatus, totals, top, daily] = await Promise.all([
    Order.aggregate<{ _id: OrderStatus; n: number; amount: number }>([{ $match: inRange }, { $group: { _id: '$status', n: { $sum: 1 }, amount: { $sum: '$total' } } }]),
    Order.aggregate<{ orders: number; revenue: number }>([{ $match: sales }, { $group: { _id: null, orders: { $sum: 1 }, revenue: { $sum: '$total' } } }]),
    Order.aggregate<{ _id: { code: string; title: string }; qty: number; revenue: number }>([
      { $match: sales },
      { $unwind: '$items' },
      { $group: { _id: { code: '$items.code', title: '$items.title' }, qty: { $sum: '$items.qty' }, revenue: { $sum: { $multiply: ['$items.price', '$items.qty'] } } } },
      { $sort: { revenue: -1 } },
      { $limit: 10 },
    ]),
    Order.aggregate<{ _id: string; revenue: number; orders: number }>([
      { $match: sales },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: IST } }, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
    ]),
  ]);

  const byDay = new Map(daily.map((d) => [d._id, d]));
  const t = totals[0] ?? { orders: 0, revenue: 0 };
  return {
    from: r.fromDay,
    to: r.toDay,
    orders: t.orders,
    revenue: t.revenue,
    averageOrder: t.orders ? Math.round(t.revenue / t.orders) : 0,
    byStatus: Object.fromEntries(byStatus.map((s) => [s._id, { orders: s.n, amount: s.amount }])) as Partial<Record<OrderStatus, { orders: number; amount: number }>>,
    topProducts: top.map((p) => ({ code: p._id.code, title: p._id.title, qty: p.qty, revenue: p.revenue })),
    daily: r.days.map((day) => ({ day, revenue: byDay.get(day)?.revenue ?? 0, orders: byDay.get(day)?.orders ?? 0 })),
  };
}

export async function waClicksReport(raw: unknown, actor: Actor) {
  assertActor(actor);
  const q = rangeQuery.parse(raw);
  const r = istRange(q.from, q.to);
  await connectDb();
  const match = { at: { $gte: r.from, $lte: r.to } };

  const [perProduct, daily] = await Promise.all([
    WhatsappClick.aggregate<{ _id: string; taps: number; title?: string; code?: string }>([
      { $match: match },
      { $group: { _id: '$productId', taps: { $sum: 1 } } },
      { $sort: { taps: -1 } },
      { $limit: 10 },
      { $lookup: { from: 'products', localField: '_id', foreignField: '_id', as: 'p' } },
      { $project: { taps: 1, title: { $arrayElemAt: ['$p.title', 0] }, code: { $arrayElemAt: ['$p.code', 0] } } },
    ]),
    WhatsappClick.aggregate<{ _id: string; taps: number }>([
      { $match: match },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$at', timezone: IST } }, taps: { $sum: 1 } } },
    ]),
  ]);
  const byDay = new Map(daily.map((d) => [d._id, d.taps]));
  return {
    from: r.fromDay,
    to: r.toDay,
    total: daily.reduce((s, d) => s + d.taps, 0),
    products: perProduct.map((p) => ({ productId: String(p._id), title: p.title ?? 'Deleted product', code: p.code ?? '', taps: p.taps })),
    daily: r.days.map((day) => ({ day, taps: byDay.get(day) ?? 0 })),
  };
}
