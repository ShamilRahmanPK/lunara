import Link from 'next/link';
import { formatPaise } from '@/lib/money';
import { BOARD_TABS, STATUS_LABEL } from '@/lib/order-labels';
import { requireActor } from '@/lib/session';
import { timeAgo } from '@/lib/time';
import { listOrders } from '@/modules/orders/service';
import type { OrderStatus } from '@/modules/orders/status-machine';
import { StatusActions } from '@/components/admin/StatusActions';

export const dynamic = 'force-dynamic';

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  const sp = await searchParams;
  const status = sp.status ?? (sp.q ? undefined : 'confirmed');
  const { items, counts, total } = await listOrders({ ...sp, status }, await requireActor());
  const tabHref = (s: string) => `/admin/orders?status=${s}`;
  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="font-display text-2xl">Orders</h1>
        <Link href="/admin/orders/new" className="flex min-h-11 items-center bg-brand px-4 text-sm text-white">
          + New order
        </Link>
      </div>
      <form className="mb-3">
        <input name="q" defaultValue={sp.q} placeholder="Search order no., name, phone, tracking" className="min-h-12 w-full border border-black/20 px-3" />
      </form>
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4">
        {BOARD_TABS.map((s) => (
          <Link key={s} href={tabHref(s)} className={`flex min-h-11 items-center whitespace-nowrap border px-4 text-sm ${status === s ? 'bg-brand text-white' : ''}`}>
            {STATUS_LABEL[s]} ({counts[s] ?? 0})
          </Link>
        ))}
      </div>
      {sp.q && <p className="mb-2 text-sm opacity-60">{total} result(s) for “{sp.q}”</p>}
      <ul className="space-y-3">
        {items.map((o) => (
          <li key={String(o._id)} className="border p-3">
            <Link href={`/admin/orders/${o._id}`} className="block">
              <div className="flex justify-between">
                <span className="font-medium">{o.orderNumber}</span>
                <span className="font-medium">{formatPaise(o.total)}</span>
              </div>
              <div className="text-sm">{o.customer.name}</div>
              <div className="text-xs opacity-60">
                {o.items.length} item(s) · {timeAgo(o.createdAt!)}
                {sp.q && ` · ${STATUS_LABEL[o.status]}`}
              </div>
            </Link>
            <div className="mt-3">
              <StatusActions orderId={String(o._id)} status={o.status as OrderStatus} trackingNumber={o.shipping?.trackingNumber} compact />
            </div>
          </li>
        ))}
        {items.length === 0 && <li className="border p-6 text-center text-sm opacity-60">No orders here.</li>}
      </ul>
    </>
  );
}
