import { PageShell, Section } from '@/components/shop/PageShell';
import { getSettings } from '@/modules/cms/service';
import { DEFAULT_DELIVERY_ESTIMATE, DEFAULT_RETURNS_POLICY } from '@/modules/cms/settings.model';
import { formatPaise } from '@/lib/money';

export const metadata = { title: 'Shipping and returns | Lunara' };
export const revalidate = 60;

export default async function ShippingPage() {
  const s = await getSettings();
  const days = s.deliveryEstimate ?? DEFAULT_DELIVERY_ESTIMATE;
  const returns = (s.returnsPolicy ?? DEFAULT_RETURNS_POLICY).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return (
    <PageShell title="Shipping and returns">
      <Section title="Where we deliver">
        <p>We deliver to addresses across India only. All prices are in Indian rupees (₹).</p>
      </Section>
      <Section title="Delivery">
        <p>We pack every order ourselves and post it by India Post. Delivery usually takes {days} after we post it.</p>
        <p>
          {s.shippingFee === 0
            ? 'Delivery is free.'
            : `Delivery costs ${formatPaise(s.shippingFee)}${s.freeShippingAbove ? `, and it is free on orders of ${formatPaise(s.freeShippingAbove)} or more` : ''}.`}{' '}
          We confirm the final amount with you in the chat before you pay.
        </p>
        <p>When your order is posted, we send you the India Post tracking number on WhatsApp.</p>
      </Section>
      <Section title="Payment">
        <p>You pay by UPI or bank transfer in the WhatsApp chat. We pack your order after we receive the payment.</p>
      </Section>
      <Section title="Returns and refunds">
        {returns.map((p, i) => <p key={i}>{p}</p>)}
      </Section>
    </PageShell>
  );
}
