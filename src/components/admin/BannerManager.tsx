'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, btnGhost, btnPrimary, Field, inputCls } from './fields';
import { PhotoUploader, type Img } from './PhotoUploader';

export type BannerRow = { id: string; position: 'home_hero' | 'home_strip'; image: Img; mobileImage?: Img; link?: string; sortOrder: number; isActive: boolean };

const POSITION = { home_hero: 'Home banner (large, slides)', home_strip: 'Home strip (thin band)' } as const;
const SIZE_HINT = { home_hero: 'Wide photo, about 1600 × 600 px. Add a tall version for phones (800 × 1000 px).', home_strip: 'Thin wide image, about 1600 × 300 px.' } as const;

export function BannerManager({ items }: { items: BannerRow[] }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState<string | null>(null);
  const [form, setForm] = useState<{ position: 'home_hero' | 'home_strip'; image: Img[]; mobile: Img[]; link: string }>({ position: 'home_hero', image: [], mobile: [], link: '' });
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<unknown>) {
    setError('');
    try {
      await fn();
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    }
  }

  async function move(row: BannerRow, dir: -1 | 1) {
    const group = items.filter((b) => b.position === row.position);
    const i = group.findIndex((b) => b.id === row.id);
    const other = group[i + dir];
    if (!other) return;
    // swap positions; use indexes so duplicate sortOrders can't cause a no-op
    await run(() => Promise.all(group.map((b, n) => {
      const target = b.id === row.id ? i + dir : b.id === other.id ? i : n;
      return target === n && b.sortOrder === n ? null : api(`/api/admin/banners/${b.id}`, 'PATCH', { sortOrder: target });
    })));
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!form.image[0]) return setError('Please choose a photo for the banner');
    setBusy(true);
    await run(async () => {
      await api('/api/admin/banners', 'POST', { position: form.position, image: form.image[0], mobileImage: form.mobile[0], link: form.link || undefined });
      setForm({ ...form, image: [], mobile: [], link: '' });
    });
    setBusy(false);
  }

  const groups = (['home_hero', 'home_strip'] as const).map((pos) => ({ pos, rows: items.filter((b) => b.position === pos) }));

  return (
    <div className="space-y-8">
      {groups.map(({ pos, rows }) => (
        <section key={pos}>
          <h2 className="mb-2 text-xl">{POSITION[pos]}</h2>
          {rows.length === 0 && <p className="border p-4 text-sm opacity-60">None yet.</p>}
          <ul className="space-y-3">
            {rows.map((b, i) => (
              <li key={b.id} className={`border p-3 ${b.isActive ? '' : 'opacity-60'}`}>
                <div className="relative h-24 overflow-hidden bg-black/5">
                  <Image src={b.image.url} alt="" fill sizes="(max-width:768px) 100vw, 700px" className="object-cover" />
                </div>
                <p className="mt-2 text-sm">{b.link ? `Opens: ${b.link}` : 'No link'}{b.mobileImage ? ' · has phone version' : ''}{b.isActive ? '' : ' · hidden'}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button className={btnGhost} disabled={i === 0} onClick={() => move(b, -1)}>Move up</button>
                  <button className={btnGhost} disabled={i === rows.length - 1} onClick={() => move(b, 1)}>Move down</button>
                  <button className={btnGhost} onClick={() => run(() => api(`/api/admin/banners/${b.id}`, 'PATCH', { isActive: !b.isActive }))}>{b.isActive ? 'Hide' : 'Show'}</button>
                  <button className={`${btnGhost} text-red-700`} onClick={() => setConfirming(b.id)}>Delete</button>
                </div>
                {confirming === b.id && (
                  <div className="mt-3 space-y-2 border border-red-300 p-3 text-sm">
                    <p>Delete this banner? This cannot be undone.</p>
                    <div className="flex gap-2">
                      <button className={btnPrimary} onClick={async () => { await run(() => api(`/api/admin/banners/${b.id}`, 'DELETE')); setConfirming(null); }}>Yes, delete</button>
                      <button className={btnGhost} onClick={() => setConfirming(null)}>Keep it</button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}

      <form onSubmit={add} className="space-y-4 border p-3">
        <h2 className="font-medium">Add a banner</h2>
        <Field label="Where should it appear?">
          <select className={inputCls} value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value as typeof form.position })}>
            <option value="home_hero">{POSITION.home_hero}</option>
            <option value="home_strip">{POSITION.home_strip}</option>
          </select>
        </Field>
        <div>
          <p className="mb-2 text-sm font-medium">Banner photo</p>
          <PhotoUploader max={1} value={form.image} onChange={(image) => setForm({ ...form, image })} />
          <p className="mt-1 text-xs opacity-60">{SIZE_HINT[form.position]}</p>
        </div>
        {form.position === 'home_hero' && (
          <div>
            <p className="mb-2 text-sm font-medium">Phone version (optional)</p>
            <PhotoUploader max={1} value={form.mobile} onChange={(mobile) => setForm({ ...form, mobile })} />
          </div>
        )}
        <Field label="Where should a tap go? (optional)" hint="For example /c/earrings, or a product page like /p/gold-hoops">
          <input className={inputCls} value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} placeholder="/c/earrings" />
        </Field>
        {error && <p className="text-sm text-red-700">{error}</p>}
        <button disabled={busy} className={`${btnPrimary} w-full`}>{busy ? 'Saving…' : 'Add banner'}</button>
      </form>
      {error && !busy && <p className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
