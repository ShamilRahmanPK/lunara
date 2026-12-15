'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';

export type Filters = { sort: string; min: string; max: string; anti: boolean };

const SORTS = [['new', 'Newest'], ['popular', 'Most popular'], ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low']] as const;
const PRESETS = [['Under ₹300', '', '300'], ['₹300 to ₹600', '300', '600'], ['₹600 to ₹1,000', '600', '1000'], ['Above ₹1,000', '1000', '']] as const;

export function FilterSheet({ basePath, current, activeCount }: { basePath: string; current: Filters; activeCount: number }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [f, setF] = useState(current);

  const open = () => {
    setF(current);
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();

  function apply(next: Filters) {
    const qs = new URLSearchParams();
    if (next.sort && next.sort !== 'new') qs.set('sort', next.sort);
    if (next.min) qs.set('min', next.min);
    if (next.max) qs.set('max', next.max);
    if (next.anti) qs.set('antiTarnish', 'true');
    const s = qs.toString();
    router.push(s ? `${basePath}?${s}` : basePath, { scroll: false });
    close();
  }

  const field = 'min-h-12 w-full border border-mist bg-surface px-3 text-[16px] focus:border-accent-deep focus:outline-none';
  const preset = (on: boolean) => `min-h-11 border px-4 text-[15px] transition-colors ${on ? 'border-brand bg-brand text-surface' : 'border-mist hover:border-accent-deep'}`;

  return (
    <>
      <button type="button" onClick={open} className="inline-flex min-h-11 items-center gap-2 border border-ink/25 px-5 text-[15px] transition-colors hover:border-accent-deep hover:text-accent-deep">
        Filter and sort{activeCount > 0 && <span className="flex h-5 min-w-5 items-center justify-center bg-brand px-1 text-xs text-surface">{activeCount}</span>}
      </button>

      <dialog
        ref={dialog}
        aria-label="Filter and sort"
        onClick={(e) => e.target === dialog.current && close()}
        className="sheet fixed inset-x-0 bottom-0 top-auto m-0 max-h-[90vh] w-full max-w-none overflow-y-auto bg-surface p-0 text-ink backdrop:bg-brand-deep/50 md:bottom-0 md:left-auto md:right-0 md:top-0 md:max-h-none md:w-[26rem]"
      >
        <div className="flex items-center justify-between border-b border-mist px-6 py-4">
          <h2 className="text-2xl">Filter and sort</h2>
          <button type="button" onClick={close} aria-label="Close" className="flex h-11 w-11 items-center justify-center text-2xl leading-none">×</button>
        </div>

        <div className="space-y-8 px-6 py-6">
          <fieldset>
            <legend className="mb-3 text-[15px] text-ink/65">Sort by</legend>
            <div className="grid gap-1">
              {SORTS.map(([v, label]) => (
                <label key={v} className="flex min-h-11 cursor-pointer items-center gap-3 text-[16px]">
                  <input type="radio" name="sort" checked={f.sort === v} onChange={() => setF({ ...f, sort: v })} className="h-5 w-5 accent-[rgb(18,51,45)]" />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-3 text-[15px] text-ink/65">Price</legend>
            <div className="mb-3 flex flex-wrap gap-2">
              {PRESETS.map(([label, min, max]) => (
                <button key={label} type="button" onClick={() => setF({ ...f, min, max })} className={preset(f.min === min && f.max === max)}>{label}</button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm text-ink/65">From (₹)<input inputMode="numeric" className={`${field} mt-1`} value={f.min} onChange={(e) => setF({ ...f, min: e.target.value.replace(/\D/g, '') })} placeholder="0" /></label>
              <label className="text-sm text-ink/65">To (₹)<input inputMode="numeric" className={`${field} mt-1`} value={f.max} onChange={(e) => setF({ ...f, max: e.target.value.replace(/\D/g, '') })} placeholder="Any" /></label>
            </div>
          </fieldset>

          <label className="flex min-h-12 cursor-pointer items-center gap-3 text-[16px]">
            <input type="checkbox" checked={f.anti} onChange={(e) => setF({ ...f, anti: e.target.checked })} className="h-5 w-5 accent-[rgb(18,51,45)]" />
            Anti-tarnish pieces only
          </label>
        </div>

        <div className="sticky bottom-0 flex gap-3 border-t border-mist bg-surface px-6 py-4">
          <button type="button" onClick={() => apply({ sort: 'new', min: '', max: '', anti: false })} className="min-h-12 flex-1 border border-ink/25 text-[15px] transition-colors hover:border-accent-deep">Clear all</button>
          <button type="button" onClick={() => apply(f)} className="btn-sheen min-h-12 flex-[2] bg-brand text-[16px] text-surface">Show results</button>
        </div>
      </dialog>
    </>
  );
}
