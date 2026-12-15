'use client';

import { useRef, useState } from 'react';
import { api, btnGhost } from './fields';

export type Vid = { publicId: string; url: string };
const MAX_MB = 50;

export function VideoUploader({ value, onChange }: { value?: Vid | null; onChange: (v: Vid | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function pick(file?: File) {
    if (!file) return;
    setError('');
    if (file.size > MAX_MB * 1024 * 1024) return setError(`This video is too big (${Math.round(file.size / 1048576)} MB). Keep it under ${MAX_MB} MB, around 10 to 20 seconds.`);
    setBusy(true);
    try {
      const sig = await api<{ cloudName: string; apiKey: string; timestamp: number; signature: string; folder: string }>('/api/admin/uploads/sign', 'POST', { resourceType: 'video' });
      const form = new FormData();
      form.set('file', file);
      form.set('api_key', sig.apiKey);
      form.set('timestamp', String(sig.timestamp));
      form.set('signature', sig.signature);
      form.set('folder', sig.folder);
      const res = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/video/upload`, { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message ?? 'Upload failed');
      onChange({ publicId: data.public_id, url: data.secure_url });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  return (
    <div>
      {value && <video src={value.url} controls playsInline className="mb-3 aspect-video w-full max-w-sm bg-black" />}
      <input ref={input} type="file" accept="video/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
      <div className="flex gap-2">
        <button type="button" className={btnGhost} disabled={busy} onClick={() => input.current?.click()}>
          {busy ? 'Uploading video…' : value ? 'Replace video' : 'Add video'}
        </button>
        {value && !busy && <button type="button" className={`${btnGhost} text-red-700`} onClick={() => onChange(null)}>Remove</button>}
      </div>
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
