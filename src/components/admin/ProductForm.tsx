'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { paiseToRupees, rupeesToPaise } from '@/lib/money';
import { api, btnGhost, btnPrimary, Field, inputCls, Toggle } from './fields';
import { PhotoUploader, type Img } from './PhotoUploader';
import { VideoUploader, type Vid } from './VideoUploader';

type Variant = { size: string; color: string; stock: string }; // stock is text while typing so the box can be cleared
export type ProductFormValue = {
  id?: string;
  code?: string;
  title: string;
  categoryId: string;
  description: string;
  price: number; // paise
  compareAtPrice?: number;
  material: string;
  tags: string;
  weightGrams: number;
  images: Img[];
  video?: Vid | null;
  variants: { size?: string; color?: string; stock: number }[];
  isAntiTarnish: boolean;
  isFeatured: boolean;
  isNewArrival: boolean;
  isActive: boolean;
};

export const emptyProduct: ProductFormValue = {
  title: '',
  categoryId: '',
  description: '',
  price: 0,
  material: '',
  tags: '',
  weightGrams: 10,
  images: [],
  variants: [],
  isAntiTarnish: false,
  isFeatured: false,
  isNewArrival: true,
  isActive: true,
};

const rupeeStr = (paise?: number) => (paise ? String(paiseToRupees(paise)) : '');

export function ProductForm({ initial, categories }: { initial: ProductFormValue; categories: { id: string; name: string }[] }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [price, setPrice] = useState(rupeeStr(initial.price));
  const [weight, setWeight] = useState(String(initial.weightGrams));
  const [compare, setCompare] = useState(rupeeStr(initial.compareAtPrice));
  const [variants, setVariants] = useState<Variant[]>(
    initial.variants.length ? initial.variants.map((x) => ({ size: x.size ?? '', color: x.color ?? '', stock: String(x.stock) })) : [{ size: '', color: '', stock: '0' }],
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const set = <K extends keyof ProductFormValue>(k: K, val: ProductFormValue[K]) => setV((p) => ({ ...p, [k]: val }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      const body = {
        title: v.title,
        categoryId: v.categoryId,
        description: v.description,
        price: rupeesToPaise(Number(price)),
        compareAtPrice: compare ? rupeesToPaise(Number(compare)) : undefined,
        material: v.material || undefined,
        tags: v.tags.split(',').map((t) => t.trim()).filter(Boolean),
        weightGrams: Number(weight),
        images: v.images,
        video: v.video ?? (v.id ? null : undefined),
        variants: variants.map((x) => ({ size: x.size || undefined, color: x.color || undefined, stock: Math.max(0, Math.floor(Number(x.stock))) || 0 })),
        isAntiTarnish: v.isAntiTarnish,
        isFeatured: v.isFeatured,
        isNewArrival: v.isNewArrival,
        isActive: v.isActive,
      };
      if (v.id) {
        await api(`/api/admin/products/${v.id}`, 'PATCH', body);
        setSaved(true);
        router.refresh();
      } else {
        await api('/api/admin/products', 'POST', body);
        router.push('/admin/products');
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save');
    } finally {
      setBusy(false);
    }
  }

  async function deleteForever() {
    setDeleting(true);
    setError('');
    try {
      await api(`/api/admin/products/${v.id}?permanent=true`, 'DELETE');
      router.push('/admin/products');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete');
      setDeleting(false);
    }
  }

  const setVariant = (i: number, patch: Partial<Variant>) => setVariants((vs) => vs.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  return (
    <form onSubmit={save} className="space-y-7">
      {v.code && <p className="text-sm opacity-60">Product code: {v.code}</p>}

      <section>
        <h2 className="mb-2 text-xl">Photos</h2>
        <PhotoUploader value={v.images} onChange={(imgs) => set('images', imgs)} />
        <p className="mt-1 text-xs opacity-60">The first photo is the cover. Use the arrows to reorder.</p>
      </section>

      <section>
        <h2 className="mb-2 text-xl">Video</h2>
        <VideoUploader value={v.video} onChange={(vid) => set('video', vid)} />
        <p className="mt-1 text-[13px] text-ink/55">Optional. A short clip of the piece being worn or turned in the light. It shows after the photos.</p>
      </section>

      <Field label="Name">
        <input required className={inputCls} value={v.title} onChange={(e) => set('title', e.target.value)} />
      </Field>
      <Field label="Category">
        <select required className={inputCls} value={v.categoryId} onChange={(e) => set('categoryId', e.target.value)} disabled={Boolean(v.id)}>
          <option value="">Choose…</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Price (₹)">
          <input required inputMode="decimal" className={inputCls} value={price} onChange={(e) => setPrice(e.target.value)} />
        </Field>
        <Field label="Old price (₹)" hint="Optional, shown struck through">
          <input inputMode="decimal" className={inputCls} value={compare} onChange={(e) => setCompare(e.target.value)} />
        </Field>
      </div>

      <section>
        <h2 className="mb-2 text-xl">Sizes / colours and stock</h2>
        <p className="mb-2 text-xs opacity-60">If the product has only one option, leave size and colour empty and set the stock.</p>
        <div className="space-y-2">
          {variants.map((x, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_5rem_auto] gap-2">
              <input aria-label="Size" placeholder="Size" className={inputCls} value={x.size} onChange={(e) => setVariant(i, { size: e.target.value })} />
              <input aria-label="Colour" placeholder="Colour" className={inputCls} value={x.color} onChange={(e) => setVariant(i, { color: e.target.value })} />
              <input aria-label="Stock" inputMode="numeric" placeholder="0" className={inputCls} value={x.stock} onChange={(e) => setVariant(i, { stock: e.target.value.replace(/\D/g, '') })} />
              <button type="button" className="min-h-12 min-w-11 text-red-700" aria-label="Remove option" disabled={variants.length === 1} onClick={() => setVariants(variants.filter((_, j) => j !== i))}>
                ✕
              </button>
            </div>
          ))}
        </div>
        <button type="button" className={`${btnGhost} mt-2`} onClick={() => setVariants([...variants, { size: '', color: '', stock: '0' }])}>
          + Add option
        </button>
      </section>

      <Field label="Description">
        <textarea rows={4} className={`${inputCls} py-2`} value={v.description} onChange={(e) => set('description', e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Material">
          <input className={inputCls} value={v.material} onChange={(e) => set('material', e.target.value)} />
        </Field>
        <Field label="Weight (grams)" hint="In grams. Decimals are fine, like 7.5">
          <input required inputMode="decimal" placeholder="e.g. 7.5" className={inputCls} value={weight} onChange={(e) => setWeight(e.target.value.replace(/[^\d.]/g, '').replace(/^(\d*\.\d*).*$/, '$1'))} />
        </Field>
      </div>
      <Field label="Tags" hint="Comma separated, e.g. hoops, gold, party">
        <input className={inputCls} value={v.tags} onChange={(e) => set('tags', e.target.value)} />
      </Field>

      <div>
        <Toggle label="Anti-tarnish" checked={v.isAntiTarnish} onChange={(e) => set('isAntiTarnish', e.target.checked)} />
        <Toggle label="Featured" checked={v.isFeatured} onChange={(e) => set('isFeatured', e.target.checked)} />
        <Toggle label="New arrival" checked={v.isNewArrival} onChange={(e) => set('isNewArrival', e.target.checked)} />
        <Toggle label="Show on website" checked={v.isActive} onChange={(e) => set('isActive', e.target.checked)} />
      </div>

      {error && <p className="text-sm text-red-700">{error}</p>}
      {saved && <p className="text-sm text-green-700">Saved. It is live on the website.</p>}
      <button disabled={busy} className={`${btnPrimary} w-full`}>
        {busy ? 'Saving…' : v.id ? 'Save changes' : 'Add product'}
      </button>

      {v.id && (
        <section className="mt-4 border-t border-mist pt-6">
          <h2 className="mb-1 text-xl">Remove this product</h2>
          <p className="mb-3 text-[15px] text-ink/65">To stop selling it for now, untick “Show on website” above and save. You can bring it back any time.</p>
          {!confirmDelete ? (
            <button type="button" onClick={() => setConfirmDelete(true)} className={`${btnGhost} border-red-300 text-red-700`}>Delete forever…</button>
          ) : (
            <div role="alertdialog" aria-label="Confirm delete" className="space-y-3 border border-red-300 bg-white p-4">
              <p className="text-[16px]">Delete <strong>{v.title}</strong> ({v.code}) for good?</p>
              <ul className="list-disc space-y-1 pl-5 text-[15px] text-ink/70">
                <li>It disappears from the shop and from your product list, and this cannot be undone.</li>
                <li>Orders you already logged keep their details.</li>
                <li>If you only want to stop selling it, hide it instead.</li>
              </ul>
              <div className="flex flex-wrap gap-3">
                <button type="button" disabled={deleting} onClick={deleteForever} className="min-h-12 bg-red-700 px-5 text-white disabled:opacity-60">{deleting ? 'Deleting…' : 'Yes, delete forever'}</button>
                <button type="button" disabled={deleting} onClick={() => setConfirmDelete(false)} className={btnGhost}>Keep it</button>
              </div>
            </div>
          )}
        </section>
      )}
    </form>
  );
}
