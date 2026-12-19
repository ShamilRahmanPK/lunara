export function PageShell({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-2xl px-6 py-16 md:py-24">
      <h1 className="text-4xl md:text-5xl">{title}</h1>
      <div className="zari mt-6 w-24" />
      {intro && <p className="mt-8 text-[17px] leading-[1.8] text-ink/80">{intro}</p>}
      <div className="mt-10 space-y-10">{children}</div>
    </article>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="font-display text-2xl">{title}</h2>
      <div className="mt-3 space-y-4 text-[17px] leading-[1.8] text-ink/75">{children}</div>
    </section>
  );
}
