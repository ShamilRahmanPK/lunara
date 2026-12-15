import Link from 'next/link';
import { requireActor } from '@/lib/session';
import { listBannersAdmin } from '@/modules/cms/service';
import { BannerManager } from '@/components/admin/BannerManager';

export const dynamic = 'force-dynamic';

export default async function BannersPage() {
  const banners = await listBannersAdmin(await requireActor());
  return (
    <>
      <Link href="/admin/settings" className="text-sm opacity-60">← Settings</Link>
      <h1 className="mb-1 font-display text-2xl">Banners</h1>
      <p className="mb-5 text-sm opacity-70">The pictures at the top of your home page. Changes show on the website within a minute.</p>
      <BannerManager
        items={banners.map((b) => ({
          id: String(b._id),
          position: b.position,
          image: { publicId: b.image.publicId, url: b.image.url },
          mobileImage: b.mobileImage ? { publicId: b.mobileImage.publicId, url: b.mobileImage.url } : undefined,
          link: b.link,
          sortOrder: b.sortOrder,
          isActive: b.isActive,
        }))}
      />
    </>
  );
}
