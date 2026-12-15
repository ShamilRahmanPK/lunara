import Link from 'next/link';
import { formatPaise } from '@/lib/money';
import { requireActor } from '@/lib/session';
import { istRange, todayIST } from '@/lib/time';
import { getSettings } from '@/modules/cms/service';
import { listLowStock } from '@/modules/inventory/service';
import { listOrders } from '@/modules/orders/service';
import { salesReport, waClicksReport } from '@/modules/orders/reports';

export const dynamic = 'force-dynamic';

function Tile({ href, label, value, note }: { href: string; label: string; value: string; note?: string }) {
  return (
    <Link href={href} className="group block border border-mist bg-white p-4 transition-colors hover:border-accent-deep">
      <p className="text-[14px] text-ink/60">{label}</p>
      <p className="mt-1 font-display text-3xl">{value}</p>
      {note && <p className="mt-1 text-[13px] text-ink/50">{note}</p>}
    </Link>
  );
}

export default async function Dashboard() {
  const actor = await requireActor();
  const settings = await getSettings();
  const today = todayIST();
  const r = istRange(today, today);
  const q = { from: r.fromDay, to: r.toDay };
  const [low, orders, sales, taps] = await Promise.all([
    listLowStock(settings.lowStockThreshold),
    listOrders({}, actor),
    salesReport(q, actor),
    waClicksReport(q, actor),
  ]);
  const toPack = (orders.counts.confirmed ?? 0) + (orders.counts.pending_payment ?? 0);
  const toDeliver = (orders.counts.packed ?? 0) + (orders.counts.shipped ?? 0) + (orders.counts.out_for_delivery ?? 0);

  return (
    <>
      <h1 className="text-3xl">Today</h1>
      <p className="mb-5 mt-1 text-[15px] text-ink/60">Here is how the shop is doing.</p>

      <div className="grid grid-cols-2 gap-3">
        <Tile href="/admin/orders" label="Orders to pack" value={String(toPack)} note={toDeliver ? `${toDeliver} on the way` : undefined} />
        <Tile href="/admin/reports" label="Sales today" value={formatPaise(sales.revenue)} note={`${sales.orders} ${sales.orders === 1 ? 'order' : 'orders'}`} />
        <Tile href="/admin/reports" label="WhatsApp taps today" value={String(taps.total)} />
        <Tile href="/admin/products" label="Running low" value={String(low.length)} note={low.length ? 'pieces to restock' : 'all good'} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Link href="/admin/orders/new" className="flex min-h-12 items-center justify-center bg-brand text-surface transition-colors hover:bg-brand-deep">Log a new order</Link>
        <Link href="/admin/products/new" className="flex min-h-12 items-center justify-center border border-ink/25 transition-colors hover:border-accent-deep">Add a product</Link>
      </div>

      <h2 className="mb-3 mt-8 text-2xl">Low stock</h2>
      {low.length === 0 ? (
        <p className="text-[15px] text-ink/60">Nothing is running low.</p>
      ) : (
        <ul className="divide-y divide-mist border border-mist bg-white">
          {low.map((l) => (
            <li key={l.sku} className="flex items-center justify-between gap-3 p-4 text-[15px]">
              <span>{l.title}<span className="block text-[13px] text-ink/50">{l.sku}</span></span>
              <span className={`shrink-0 font-medium ${l.stock === 0 ? 'text-red-700' : 'text-accent-deep'}`}>{l.stock === 0 ? 'Sold out' : `${l.stock} left`}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
