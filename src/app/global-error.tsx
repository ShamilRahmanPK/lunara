'use client';

/** Last resort: shown if the page layout itself fails, so it carries its own styles and no fonts or Tailwind. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: '#FBFAF7', color: '#1C1B19', fontFamily: 'Georgia, serif' }}>
        <main style={{ maxWidth: 560, margin: '0 auto', padding: '30vh 24px 0' }}>
          <div style={{ width: 96, height: 3, borderTop: '1px solid #B8935A', borderBottom: '1px solid #B8935A' }} />
          <h1 style={{ fontSize: 40, fontWeight: 400, margin: '32px 0 0' }}>Something went wrong</h1>
          <p style={{ fontFamily: 'system-ui, sans-serif', fontSize: 17, lineHeight: 1.6, opacity: 0.7 }}>Please try again in a moment. If it keeps happening, message us on WhatsApp.</p>
          <button onClick={reset} style={{ marginTop: 24, minHeight: 48, padding: '0 28px', background: '#12332D', color: '#FBFAF7', border: 0, fontSize: 16, cursor: 'pointer' }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
