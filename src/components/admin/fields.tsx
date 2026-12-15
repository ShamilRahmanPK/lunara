import type { InputHTMLAttributes, ReactNode } from 'react';

export const inputCls = 'min-h-12 w-full border border-mist bg-white px-3 text-base focus:border-accent-deep focus:outline-none';

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[15px]">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[13px] text-ink/55">{hint}</span>}
    </label>
  );
}

export function Toggle({ label, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex min-h-12 items-center gap-3">
      <input type="checkbox" className="h-6 w-6" {...props} />
      <span>{label}</span>
    </label>
  );
}

export const btnPrimary = 'btn-sheen min-h-12 bg-brand px-5 text-white transition-colors hover:bg-brand-deep disabled:opacity-60';
export const btnGhost = 'min-h-11 border border-ink/25 px-4 text-[15px] transition-colors hover:border-accent-deep disabled:opacity-40';

export async function api<T = unknown>(url: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(url, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message ?? 'Something went wrong');
  return data as T;
}
