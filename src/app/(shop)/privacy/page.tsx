import { PageShell, Section } from '@/components/shop/PageShell';
import { getSettings } from '@/modules/cms/service';
import { contactNumbers } from '@/lib/contact';

export const metadata = { title: 'Privacy policy | Lunara' };
export const revalidate = 3600;

export default async function PrivacyPage() {
  const s = await getSettings();
  const c = s.contact ?? {};
  const n = contactNumbers(s.whatsappNumber, c.phone);
  return (
    <PageShell title="Privacy policy" intro={`${s.storeName} is a small family shop in Kerala. This page explains what information we keep about you and why. We keep it simple, and we do not sell your information to anyone.`}>
      <Section title="What we collect">
        <p>When you order, you share your name, phone number and delivery address with us in the WhatsApp chat, and we write them into our order records so we can pack and post your order. We also note how you paid and the payment reference, but we never see your bank login or card details.</p>
        <p>When you tap “Order on WhatsApp” on this website, we record which piece you tapped, the page you were on, and your browser type. This helps us see which pieces people like. It does not include your name or phone number.</p>
        <p>This website has no customer accounts and does not use advertising or tracking cookies.</p>
      </Section>
      <Section title="How we use it">
        <p>We use your details only to confirm, pack, post and support your order, to keep accounts and records as the law requires, and to answer your questions. We do not send marketing messages unless you ask us to.</p>
      </Section>
      <Section title="Who else sees it">
        <p>Your name, address and phone number go on the parcel and are given to India Post to deliver it. We use trusted services to run the shop: a hosting service, a database service in India, and an image service for our product photos. They process data for us and may not use it for anything else. WhatsApp, which belongs to Meta, carries our chats under its own privacy policy.</p>
      </Section>
      <Section title="How long we keep it">
        <p>We keep order records for as long as we need them for your order, returns, and our tax and accounting records. We then delete or anonymise them.</p>
      </Section>
      <Section title="Your choices">
        <p>You can ask us to show you the details we hold about you, correct them, or delete them, unless we must keep them by law. Message us on WhatsApp{c.email ? ` or email ${c.email}` : ''} and we will deal with it.</p>
      </Section>
      <Section title="Contact">
        <p>{s.storeName}{c.address ? `, ${c.address}` : ''}. WhatsApp {n.whatsapp}{n.call ? `. Phone ${n.call}` : ''}{c.email ? `. Email ${c.email}` : ''}.</p>
        <p className="text-[15px] text-ink/55">We may update this page. The latest version is always here.</p>
      </Section>
    </PageShell>
  );
}
