import { requireActor } from '@/lib/session';
import { getSettings } from '@/modules/cms/service';
import { NewOrderForm } from '@/components/admin/NewOrderForm';

export const dynamic = 'force-dynamic';

export default async function NewOrderPage() {
  const actor = await requireActor();
  const s = await getSettings();
  return (
    <>
      <h1 className="mb-4 font-display text-2xl">New order</h1>
      <p className="mb-4 text-sm opacity-70">Log an order after the customer has paid.</p>
      <NewOrderForm shippingFee={s.shippingFee} freeShippingAbove={s.freeShippingAbove} isOwner={actor.role === 'owner'} />
    </>
  );
}
