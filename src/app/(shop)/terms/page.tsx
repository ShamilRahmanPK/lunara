import Link from 'next/link';
import { PageShell, Section } from '@/components/shop/PageShell';
import { getSettings } from '@/modules/cms/service';
import { contactNumbers } from '@/lib/contact';

export const metadata = { title: 'Terms of sale | Lunara' };
export const revalidate = 3600;

export default async function TermsPage() {
  const s = await getSettings();
  const c = s.contact ?? {};
  const n = contactNumbers(s.whatsappNumber, c.phone);
  return (
    <PageShell title="Terms of sale" intro={`These terms apply when you buy from ${s.storeName}. By placing an order with us, you agree to them.`}>
      <Section title="Who we are">
        <p>{s.storeName} is a family jewellery shop in Kerala, India{c.address ? `, at ${c.address}` : ''}. You can reach us on WhatsApp at {n.whatsapp}{n.call ? `, by phone at ${n.call}` : ''}{c.email ? `, or by email at ${c.email}` : ''}.</p>
      </Section>
      <Section title="Ordering">
        <p>You order by messaging us on WhatsApp. An order is confirmed only when we tell you the piece is in stock and we receive your payment. Until then, we may decline an order, for example if a piece has sold out.</p>
      </Section>
      <Section title="Prices and payment">
        <p>All prices are in Indian rupees (₹). The price shown for a piece is the price you pay for it, and delivery is charged separately as we confirm in the chat. We may change prices at any time, but never for an order we have already confirmed.</p>
        <p>We accept UPI and bank transfer. Please pay only to the UPI ID or bank account we share with you in the chat.</p>
      </Section>
      <Section title="Delivery">
        <p>We deliver to addresses in India only. We post by India Post, and the delivery time we quote is an estimate, not a promise, because it depends on the postal service. Please give us a complete and correct address and a working phone number.</p>
      </Section>
      <Section title="Photos and colours">
        <p>We photograph our pieces as faithfully as we can, but colours can look a little different on different screens. Handmade and finished pieces can vary slightly.</p>
      </Section>
      <Section title="Returns and refunds">
        <p>Please read our <Link href="/shipping-returns" className="link-draw text-accent-deep">shipping and returns page</Link>. It is part of these terms.</p>
      </Section>
      <Section title="Our responsibility">
        <p>We will replace or refund a piece that arrives damaged or not as ordered, as set out on the returns page. Beyond that, our responsibility for any order is limited to the amount you paid for it.</p>
      </Section>
      <Section title="Law">
        <p>These terms are governed by the laws of India, and any dispute will be dealt with by the courts in Kerala.</p>
        <p className="text-[15px] text-ink/55">We may update these terms. The version on this page when you order is the one that applies. See also our <Link href="/privacy" className="link-draw">privacy policy</Link>.</p>
      </Section>
    </PageShell>
  );
}
