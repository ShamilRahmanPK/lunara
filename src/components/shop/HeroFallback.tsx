/** The home hero when no banner pictures have been added yet: same size and gold frame as the carousel, with a ring pattern. */
export function HeroFallback({ children }: { children: React.ReactNode }) {
  return (
    <section className="relative isolate h-[82svh] min-h-[480px] overflow-hidden bg-gradient-to-br from-brand-deep via-brand-deep to-brand md:h-[78vh] md:max-h-[740px]">
      {/* concentric gold rings, like ripples on water at moonrise */}
      <svg className="pointer-events-none absolute -right-24 top-1/2 h-[120%] -translate-y-1/2 opacity-60 md:-right-10 md:h-[135%]" viewBox="0 0 600 600" aria-hidden fill="none" stroke="rgb(184 147 90)">
        {[290, 235, 180, 125, 70].map((r, n) => (
          <circle key={r} cx="300" cy="300" r={r} strokeWidth="1" opacity={0.25 + n * 0.12} />
        ))}
      </svg>

      <svg className="hero-frame pointer-events-none absolute inset-3 h-[calc(100%-1.5rem)] w-[calc(100%-1.5rem)] md:inset-6 md:h-[calc(100%-3rem)] md:w-[calc(100%-3rem)]" aria-hidden>
        <rect x="0.5" y="0.5" pathLength={1} style={{ width: 'calc(100% - 1px)', height: 'calc(100% - 1px)' }} fill="none" stroke="rgb(184 147 90)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <rect x="6.5" y="6.5" pathLength={1} style={{ width: 'calc(100% - 13px)', height: 'calc(100% - 13px)' }} fill="none" stroke="rgb(184 147 90 / 0.7)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      </svg>

      <div className="absolute inset-0 flex items-end md:items-center">
        <div className="mx-auto w-full max-w-6xl px-8 pb-16 md:px-12 md:pb-0">{children}</div>
      </div>
    </section>
  );
}
