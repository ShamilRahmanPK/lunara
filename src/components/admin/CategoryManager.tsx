'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, btnGhost, btnPrimary, Field, inputCls } from './fields';
import { PhotoUploader, type Img } from './PhotoUploader';

type Cat = { id: string; name: string; codePrefix: string; isActive: boolean; image?: Img };

export function CategoryManager({ items }: { items: Cat[] }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [prefix, setPrefix] = useState('');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<string | null>(null);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api('/api/admin/categories', 'POST', { name, codePrefix: prefix });
      setName('');
      setPrefix('');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add');
    }
  }
  async function toggle(c: Cat) {
    await api(`/api/admin/categories/${c.id}`, 'PATCH', { isActive: !c.isActive });
    router.refresh();
  }

  async function setImage(c: Cat, img?: Img) {
    try {
      await api(`/api/admin/categories/${c.id}`, 'PATCH', { image: img ?? null });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the picture');
    }
  }

  return (
    <>
      <ul className="mb-6 divide-y border">
        {items.map((c) => (
          <li key={c.id} className="p-3">
            <div className="flex min-h-14 items-center justify-between gap-3">
              <span className={c.isActive ? '' : 'opacity-50'}>
                {c.name} <span className="text-[13px] text-ink/55">code letter {c.codePrefix}{c.image ? ' · has picture' : ''}</span>
              </span>
              <span className="flex gap-2">
                <button className={btnGhost} onClick={() => setEditing(editing === c.id ? null : c.id)}>Picture</button>
                <button className={btnGhost} onClick={() => toggle(c)}>{c.isActive ? 'Hide' : 'Show'}</button>
              </span>
            </div>
            {editing === c.id && (
              <div className="mt-3 max-w-xs">
                <PhotoUploader max={1} value={c.image ? [c.image] : []} onChange={(imgs) => setImage(c, imgs[0])} />
                <p className="mt-1 text-[13px] text-ink/55">Shown on the home page tile. Without one, we use the best-selling piece.</p>
              </div>
            )}
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="space-y-3 border p-3">
        <h2 className="font-medium">Add category</h2>
        <Field label="Name">
          <input required className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Code letter(s)" hint="1–2 letters used in product codes, e.g. N gives LN-N101. Cannot be changed later.">
          <input required maxLength={2} className={inputCls} value={prefix} onChange={(e) => setPrefix(e.target.value.toUpperCase())} />
        </Field>
        {error && <p className="text-sm text-red-700">{error}</p>}
        <button className={btnPrimary}>Add category</button>
      </form>
    </>
  );
}
