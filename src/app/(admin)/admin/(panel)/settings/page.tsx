import Link from 'next/link';
import { requireActor } from '@/lib/session';
import { getSettings } from '@/modules/cms/service';
import { DEFAULT_DELIVERY_ESTIMATE, DEFAULT_RETURNS_POLICY } from '@/modules/cms/settings.model';
import { SettingsForm } from '@/components/admin/SettingsForm';
import { AccountPanel } from '@/components/admin/AccountPanel';
import { LogoutButton } from '@/components/admin/LogoutButton';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  await requireActor();
  const s = await getSettings();
  return (
    <>
      <h1 className="mb-4 font-display text-2xl">Settings</h1>
      <div className="mb-6 space-y-2">
        <Link href="/admin/categories" className="flex min-h-12 items-center border px-4">
          Manage categories →
        </Link>
        <Link href="/admin/banners" className="flex min-h-12 items-center border px-4">
          Manage banners →
        </Link>
      </div>
      <SettingsForm
        initial={{
          storeName: s.storeName,
          whatsappNumber: s.whatsappNumber,
          upiId: s.upiId ?? '',
          upiQrImage: s.upiQrImage?.url ? { publicId: s.upiQrImage.publicId, url: s.upiQrImage.url } : undefined,
          shippingFee: s.shippingFee,
          freeShippingAbove: s.freeShippingAbove,
          lowStockThreshold: s.lowStockThreshold,
          whatsappMessageTemplate: s.whatsappMessageTemplate,
          trackingMessageTemplate: s.trackingMessageTemplate,
          trackingLink: s.trackingLink,
          deliveryEstimate: s.deliveryEstimate ?? DEFAULT_DELIVERY_ESTIMATE,
          returnsPolicy: s.returnsPolicy ?? DEFAULT_RETURNS_POLICY,
          contact: { email: s.contact?.email ?? '', phone: s.contact?.phone ?? '', address: s.contact?.address ?? '', instagram: s.contact?.instagram ?? '' },
        }}
      />
      <AccountPanel />
      <div className="mt-8">
        <LogoutButton />
      </div>
    </>
  );
}
