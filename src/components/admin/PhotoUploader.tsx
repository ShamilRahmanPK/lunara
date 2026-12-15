'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { api, btnGhost } from './fields';

export type Img = { publicId: string; url: string; alt?: string; width?: number; height?: number };

async function uploadOne(file: File): Promise<Img> {
  const sig = await api<{ cloudName: string; apiKey: string; timestamp: number; signature: string; folder: string }>(
    '/api/admin/uploads/sign',
    'POST',
    {},
  );
  const form = new FormData();
  form.set('file', file);
  form.set('api_key', sig.apiKey);
  form.set('timestamp', String(sig.timestamp));
  form.set('signature', sig.signature);
  form.set('folder', sig.folder);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`, { method: 'POST', body: form });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message ?? 'Upload failed');
  return { publicId: data.public_id, url: data.secure_url, width: data.width, height: data.height };
}

export function PhotoUploader({ value, onChange, max }: { value: Img[]; onChange: (v: Img[]) => void; max?: number }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState('');

  async function pick(files: FileList | null) {
    if (!files?.length) return;
    setError('');
    setBusy(files.length);
    const added: Img[] = [];
    const room = max ? Math.max(0, max - value.length) : files.length;
    for (const f of Array.from(files).slice(0, room)) {
      try {
        added.push(await uploadOne(f));
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Upload failed');
      }
      setBusy((n) => n - 1);
    }
    onChange([...value, ...added]);
    if (input.current) input.current.value = '';
  }

  const move = (i: number, d: number) => {
    const next = [...value];
    const [item] = next.splice(i, 1);
    next.splice(i + d, 0, item!);
    onChange(next);
  };

  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        {value.map((img, i) => (
          <div key={img.publicId} className="border p-1">
            <div className="relative aspect-square bg-black/5">
              <Image src={img.url} alt="" fill sizes="33vw" className="object-cover" />
              {i === 0 && <span className="absolute left-1 top-1 bg-accent px-1.5 text-xs text-white">Cover</span>}
            </div>
            <div className="mt-1 flex justify-between text-sm">
              <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="min-h-11 min-w-11 disabled:opacity-30" aria-label="Move earlier">
                ←
              </button>
              <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} className="min-h-11 min-w-11 text-red-700" aria-label="Remove photo">
                ✕
              </button>
              <button type="button" disabled={i === value.length - 1} onClick={() => move(i, 1)} className="min-h-11 min-w-11 disabled:opacity-30" aria-label="Move later">
                →
              </button>
            </div>
          </div>
        ))}
      </div>
      <input ref={input} type="file" accept="image/*" multiple={max !== 1} hidden onChange={(e) => pick(e.target.files)} />
      {(!max || value.length < max) && (
        <button type="button" className={`${btnGhost} mt-3`} onClick={() => input.current?.click()} disabled={busy > 0}>
          {busy > 0 ? `Uploading ${busy}…` : value.length ? 'Add more photos' : max === 1 ? 'Choose photo' : 'Add photos'}
        </button>
      )}
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
