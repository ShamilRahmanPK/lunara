'use client';

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="btn-sheen min-h-12 bg-brand px-6 text-white">
      Print or save as PDF
    </button>
  );
}
