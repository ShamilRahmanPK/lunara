'use client';

import { getImageProps } from 'next/image';
import { useEffect, useState } from 'react';

export type Slide = { id: string; desktop: string; mobile?: string; alt: string };

function SlideImage({ s, priority }: { s: Slide; priority: boolean }) {
  const common = { alt: s.alt, fill: true, priority, sizes: '100vw', quality: 80 } as const;
  const { props: d } = getImageProps({ ...common, src: s.desktop });
  const { props: m } = getImageProps({ ...common, src: s.mobile ?? s.desktop });
  const { srcSet: ds, ...rest } = d;
  return (
    <picture>
      <source media="(min-width: 768px)" srcSet={ds} />
      <source media="(max-width: 767px)" srcSet={m.srcSet} />
      <img {...rest} alt={s.alt} className="absolute inset-0 h-full w-full object-cover" />
    </picture>
  );
}

export function HeroCarousel({ slides, children }: { slides: Slide[]; children: React.ReactNode }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slides.length < 2 || paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % slides.length), 6500);
    return () => clearInterval(t);
  }, [slides.length, paused]);

  return (
    <section
      className="relative isolate h-[82svh] min-h-[480px] overflow-hidden bg-brand-deep md:h-[78vh] md:max-h-[740px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Featured collections"
    >
      {slides.map((s, n) => (
        <div key={s.id} className={`absolute inset-0 transition-opacity duration-[1400ms] ease-out ${n === i ? 'opacity-100' : 'opacity-0'}`} aria-hidden={n !== i}>
          <div className={`absolute inset-0 ${n === i ? 'scale-100' : 'scale-[1.04]'} transition-transform duration-[7000ms] ease-out`}>
            <SlideImage s={s} priority={n === 0} />
          </div>
        </div>
      ))}
      <div className="absolute inset-0 bg-gradient-to-t from-brand-deep/85 via-brand-deep/35 to-brand-deep/10 md:bg-gradient-to-r md:from-brand-deep/85 md:via-brand-deep/45 md:to-transparent" />

      {/* gold double frame, traced once on load */}
      <svg className="hero-frame pointer-events-none absolute inset-3 h-[calc(100%-1.5rem)] w-[calc(100%-1.5rem)] md:inset-6 md:h-[calc(100%-3rem)] md:w-[calc(100%-3rem)]" aria-hidden>
        <rect x="0.5" y="0.5" pathLength={1} style={{ width: 'calc(100% - 1px)', height: 'calc(100% - 1px)' }} fill="none" stroke="rgb(184 147 90)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <rect x="6.5" y="6.5" pathLength={1} style={{ width: 'calc(100% - 13px)', height: 'calc(100% - 13px)' }} fill="none" stroke="rgb(184 147 90 / 0.7)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      </svg>

      <div className="absolute inset-0 flex items-end md:items-center">
        <div className="mx-auto w-full max-w-6xl px-8 pb-16 md:px-12 md:pb-0">{children}</div>
      </div>

      {slides.length > 1 && (
        <div className="absolute inset-x-0 bottom-7 z-10 flex justify-center gap-2 md:bottom-10">
          {slides.map((s, n) => (
            <button key={s.id} type="button" onClick={() => setI(n)} aria-label={`Show slide ${n + 1}`} aria-current={n === i} className="flex h-8 items-center">
              <span className={`block h-px transition-all duration-500 ${n === i ? 'w-10 bg-accent' : 'w-5 bg-surface/60 hover:bg-surface'}`} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
