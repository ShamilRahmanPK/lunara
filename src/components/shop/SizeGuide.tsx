'use client';

import { useRef, useState } from 'react';
import type { SizeGuideData } from '@/lib/size-guides';

export function SizeGuide({ guide }: { guide: SizeGuideData }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<'chart' | 'measure'>('chart');
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setTab('chart');
          dialog.current?.showModal();
        }}
        className="mb-4 flex min-h-11 items-center gap-2 text-[15px] text-ink/75 underline underline-offset-4 transition-colors hover:text-accent-deep"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
          <path d="M3 9h18v6H3zM7 9v3M11 9v4M15 9v3M19 9v4" />
        </svg>
        Size guide
      </button>

      <dialog
        ref={dialog}
        aria-label={guide.title}
        onClick={(e) => e.target === dialog.current && close()}
        className="sheet fixed inset-x-0 bottom-0 top-auto m-0 max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain bg-surface p-0 text-ink backdrop:bg-brand-deep/50 md:bottom-0 md:left-auto md:right-0 md:top-0 md:h-dvh md:max-h-dvh md:w-[30rem]"
      >
        <div className="sticky top-0 z-10 border-b border-mist bg-surface">
          <div className="flex items-center justify-between px-6 pt-4">
            <h2 className="text-2xl">{guide.title}</h2>
            <button type="button" onClick={close} aria-label="Close" className="flex h-11 w-11 items-center justify-center text-2xl leading-none">×</button>
          </div>
          <div role="tablist" className="flex gap-6 px-6">
            {([['chart', 'Size chart'], ['measure', 'How to measure']] as const).map(([k, label]) => (
              <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)} className={`min-h-11 border-b-2 text-[15px] transition-colors ${tab === k ? 'border-brand text-ink' : 'border-transparent text-ink/55 hover:text-ink'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-8 px-6 py-6 text-[15px] leading-relaxed">
          {tab === 'chart' ? (
            <>
              <p className="text-ink/75">{guide.intro}</p>
              {guide.tables.map((t) => (
                <div key={t.heading}>
                  <h3 className="mb-2 text-lg">{t.heading}</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left">
                      <thead>
                        <tr className="border-b border-ink/30">
                          {t.columns.map((c) => <th key={c} className="py-2 pr-4 font-normal text-ink/60">{c}</th>)}
                        </tr>
                      </thead>
                      <tbody>
                        {t.rows.map((r) => (
                          <tr key={r.join('|')} className="border-b border-mist">
                            {r.map((cell, i) => <td key={i} className={`py-3 pr-4 ${i === 0 ? 'text-ink' : 'text-ink/75'}`}>{cell}</td>)}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {t.note && <p className="mt-3 text-sm text-ink/60">{t.note}</p>}
                </div>
              ))}
            </>
          ) : (
            <>
              {guide.methods.map((m) => (
                <div key={m.title}>
                  <h3 className="mb-3 text-lg">{m.title}</h3>
                  <ol className="list-decimal space-y-2 pl-5 text-ink/80">
                    {m.steps.map((s) => <li key={s}>{s}</li>)}
                  </ol>
                </div>
              ))}
            </>
          )}
          <p className="border-l border-accent pl-4 text-ink/75">{guide.tip}</p>
          <p className="text-sm text-ink/55">Still unsure? Message us on WhatsApp before you order and we will help you choose.</p>
        </div>
      </dialog>
    </>
  );
}
