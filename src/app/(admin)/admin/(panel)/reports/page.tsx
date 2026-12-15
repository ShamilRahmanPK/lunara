import Link from 'next/link';
import { formatPaise } from '@/lib/money';
import { STATUS_LABEL } from '@/lib/order-labels';
import { requireActor } from '@/lib/session';
import { istRange, todayIST } from '@/lib/time';
import { salesReport, waClicksReport } from '@/modules/orders/reports';
import type { OrderStatus } from '@/modules/orders/status-machine';

export const dynamic = 'force-dynamic';

const RANGES = [['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days']] as const;

function Bars({ data, format }: { data: { day: string; value: number }[]; format: (n: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex h-28 items-end gap-px" role="img" aria-label="Daily chart">
      {data.map((d) => (
        <div key={d.day} title={`${d.day}: ${format(d.value)}`} className="flex-1 bg-accent" style={{ height: `${Math.max(d.value ? 4 : 1, (d.value / max) * 100)}%`, opacity: d.value ? 1 : 0.25 }} />
      ))}
    </div>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="border p-3">
      <p className="text-xs opacity-60">{label}</p>
      <p className="mt-1 text-xl font-medium">{value}</p>
    </div>
  );
}

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const actor = await requireActor();
  const days = ['7', '30', '90'].includes((await searchParams).range ?? '') ? Number((await searchParams).range) : 30;
  const r = istRange(undefined, todayIST(), days);
  const q = { from: r.fromDay, to: r.toDay };
  const [sales, taps] = await Promise.all([salesReport(q, actor), waClicksReport(q, actor)]);
  const statuses = Object.entries(sales.byStatus) as [OrderStatus, { orders: number; amount: number }][];
  const maxTaps = Math.max(1, ...taps.products.map((p) => p.taps));

  return (
    <>
      <h1 className="mb-3 font-display text-2xl">Reports</h1>
      <div className="mb-5 flex gap-2 overflow-x-auto">
        {RANGES.map(([d, label]) => (
          <Link key={d} href={`/admin/reports?range=${d}`} className={`flex min-h-11 items-center whitespace-nowrap border px-4 text-sm ${String(days) === d ? 'bg-brand text-white' : ''}`}>
            {label}
          </Link>
        ))}
      </div>

      <section className="mb-8">
        <h2 className="mb-2 text-xl">Sales</h2>
        <div className="grid grid-cols-3 gap-2">
          <Tile label="Sales" value={formatPaise(sales.revenue)} />
          <Tile label="Orders" value={String(sales.orders)} />
          <Tile label="Average order" value={formatPaise(sales.averageOrder)} />
        </div>
        <p className="mb-1 mt-4 text-xs opacity-60">Sales per day</p>
        <Bars data={sales.daily.map((d) => ({ day: d.day, value: d.revenue }))} format={formatPaise} />
        <p className="mt-1 text-xs opacity-50">Cancelled, returned and unpaid orders are not counted as sales.</p>

        <h3 className="mb-2 mt-6 text-sm font-medium">Best sellers</h3>
        {sales.topProducts.length === 0 ? (
          <p className="text-sm opacity-60">No sales in this period.</p>
        ) : (
          <ul className="divide-y border">
            {sales.topProducts.map((p) => (
              <li key={p.code} className="flex justify-between gap-3 p-3 text-sm">
                <span>{p.title}<span className="block text-xs opacity-60">{p.code} · {p.qty} sold</span></span>
                <span className="font-medium">{formatPaise(p.revenue)}</span>
              </li>
            ))}
          </ul>
        )}

        <h3 className="mb-2 mt-6 text-sm font-medium">Orders by status</h3>
        <ul className="divide-y border">
          {statuses.map(([s, v]) => (
            <li key={s} className="flex justify-between p-3 text-sm"><span>{STATUS_LABEL[s]}</span><span>{v.orders} · {formatPaise(v.amount)}</span></li>
          ))}
          {statuses.length === 0 && <li className="p-3 text-sm opacity-60">No orders in this period.</li>}
        </ul>
      </section>

      <section>
        <h2 className="mb-1 font-medium">WhatsApp taps</h2>
        <p className="mb-2 text-sm opacity-70">Times customers tapped “Order on WhatsApp”: <strong>{taps.total}</strong></p>
        <Bars data={taps.daily.map((d) => ({ day: d.day, value: d.taps }))} format={(n) => `${n} taps`} />
        <h3 className="mb-2 mt-5 text-sm font-medium">Most tapped pieces</h3>
        {taps.products.length === 0 ? (
          <p className="text-sm opacity-60">No taps in this period.</p>
        ) : (
          <ul className="space-y-3">
            {taps.products.map((p) => (
              <li key={p.productId} className="text-sm">
                <div className="flex justify-between gap-3"><span>{p.title} <span className="opacity-60">{p.code}</span></span><span>{p.taps}</span></div>
                <div className="mt-1 h-1.5 bg-black/10"><div className="h-full bg-accent" style={{ width: `${(p.taps / maxTaps) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
