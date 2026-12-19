'use client';

import Image from 'next/image';
import { videoSources } from '@/lib/image-loader';
import { useCallback, useEffect, useRef, useState } from 'react';

type Img = { url: string; alt: string };

const AUTO_MS = 4500; // how long each photo stays
const TOUCH_PAUSE_MS = 9000; // after someone swipes or taps, leave their choice alone for a while

function Arrow({ dir, onClick, className = '' }: { dir: 'prev' | 'next'; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={dir === 'prev' ? 'Previous photo' : 'Next photo'}
      className={`absolute top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center bg-surface/85 text-ink shadow-sm transition-colors hover:bg-surface ${dir === 'prev' ? 'left-2' : 'right-2'} ${className}`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <path d={dir === 'prev' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
      </svg>
    </button>
  );
}

export function Gallery({ images, video, title }: { images: Img[]; video?: string; title: string }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState('50% 50%');
  const [hover, setHover] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const lastTouch = useRef(0);
  const count = images.length;
  const vid = video ? videoSources(video) : null;
  const slides = count + (video ? 1 : 0); // on a phone the video is the last slide of the swipe track

  /** Show photo n (wraps around) on both the desktop viewer and the phone swipe track. */
  const go = useCallback(
    (n: number, total = count) => {
      const next = ((n % total) + total) % total;
      setActive(next);
      const el = track.current;
      if (el && el.clientWidth) el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
    },
    [count],
  );
  const goSlide = (n: number) => go(n, slides);

  // Move on by itself, but never while the mouse is over the photos or just after a touch,
  // and not for people who asked their device for less motion.
  useEffect(() => {
    if (count < 2 || hover || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => {
      if (Date.now() - lastTouch.current < TOUCH_PAUSE_MS) return;
      if (active >= count) return; // looking at the video on a phone
      go(active + 1); // photos only: the video starts when the customer chooses it
    }, AUTO_MS);
    return () => clearInterval(t);
  }, [count, hover, active, go]);

  if (!images.length) {
    return <div className="flex aspect-[4/5] w-full items-center justify-center bg-mist/60 text-sm text-ink/40">Photo coming soon</div>;
  }

  const onScroll = () => {
    const el = track.current;
    if (el) setActive(Math.round(el.scrollLeft / el.clientWidth));
  };

  return (
    <div className="md:grid md:grid-cols-[84px_1fr] md:gap-4" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      {/* thumbnails (desktop) */}
      <div className="hidden flex-col gap-3 md:flex">
        {images.map((img, n) => (
          <button key={img.url} type="button" onClick={() => go(n)} aria-label={`Photo ${n + 1}`} className={`relative aspect-[4/5] overflow-hidden bg-mist/60 transition-opacity ${n === active ? 'opacity-100 ring-1 ring-accent-deep ring-offset-2 ring-offset-surface' : 'opacity-60 hover:opacity-100'}`}>
            <Image src={img.url} alt="" fill sizes="84px" className="object-cover" />
          </button>
        ))}
      </div>

      {/* desktop viewer with hover zoom */}
      <div
        className="relative hidden aspect-[4/5] cursor-zoom-in overflow-hidden bg-mist/60 md:block"
        onMouseEnter={() => setZoom(true)}
        onMouseLeave={() => setZoom(false)}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
        }}
      >
        {images.map((img, n) => (
          <Image key={img.url} src={img.url} alt={img.alt || title} fill priority={n === 0} sizes="(min-width:1024px) 50vw, 60vw" style={{ transformOrigin: origin }} className={`object-cover transition-[opacity,transform] duration-500 ease-out ${n === active ? 'opacity-100' : 'opacity-0'} ${zoom && n === active ? 'scale-[1.9]' : 'scale-100'}`} />
        ))}
        {count > 1 && (
          <>
            <Arrow dir="prev" onClick={() => go(active - 1)} />
            <Arrow dir="next" onClick={() => go(active + 1)} />
          </>
        )}
      </div>

      {/* mobile swipe track */}
      <div className="relative md:hidden" onTouchStart={() => (lastTouch.current = Date.now())}>
        <div ref={track} onScroll={onScroll} className="-mx-4 flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {images.map((img, n) => (
            <div key={img.url} className="relative aspect-square w-full shrink-0 snap-center bg-mist/60">
              <Image src={img.url} alt={img.alt || title} fill priority={n === 0} sizes="100vw" className="object-cover" />
            </div>
          ))}
          {video && <video src={vid!.src} poster={vid!.poster} controls playsInline preload="metadata" className="aspect-square w-full shrink-0 snap-center bg-black object-cover" />}
        </div>
        {slides > 1 && (
          <>
            <Arrow dir="prev" onClick={() => { lastTouch.current = Date.now(); goSlide(active - 1); }} className="!top-[calc(50%-0.75rem)]" />
            <Arrow dir="next" onClick={() => { lastTouch.current = Date.now(); goSlide(active + 1); }} className="!top-[calc(50%-0.75rem)]" />
          </>
        )}
        {slides > 1 && (
          <div className="mt-3 flex items-center justify-center gap-1.5" aria-hidden>
            {images.map((img, n) => (
              <span key={img.url} className={`h-px transition-all duration-300 ${n === active ? 'w-8 bg-accent-deep' : 'w-4 bg-ink/25'}`} />
            ))}
            {video && <span className={`text-[11px] leading-none transition-colors ${active === count ? 'text-accent-deep' : 'text-ink/40'}`}>Video</span>}
          </div>
        )}
      </div>
      {video && <video src={vid!.src} poster={vid!.poster} controls playsInline className="mt-4 hidden aspect-video w-full bg-black md:col-start-2 md:block" />}
    </div>
  );
}
