'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';

type Img = { url: string; alt: string };

export function Gallery({ images, video, title }: { images: Img[]; video?: string; title: string }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState('50% 50%');
  const track = useRef<HTMLDivElement>(null);

  if (!images.length) {
    return <div className="flex aspect-[4/5] w-full items-center justify-center bg-mist/60 text-sm text-ink/40">Photo coming soon</div>;
  }

  const onScroll = () => {
    const el = track.current;
    if (el) setActive(Math.round(el.scrollLeft / el.clientWidth));
  };

  return (
    <div className="md:grid md:grid-cols-[84px_1fr] md:gap-4">
      {/* thumbnails (desktop) */}
      <div className="hidden flex-col gap-3 md:flex">
        {images.map((img, n) => (
          <button key={img.url} type="button" onClick={() => setActive(n)} aria-label={`Photo ${n + 1}`} className={`relative aspect-[4/5] overflow-hidden bg-mist/60 transition-opacity ${n === active ? 'opacity-100 ring-1 ring-accent-deep ring-offset-2 ring-offset-surface' : 'opacity-60 hover:opacity-100'}`}>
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
      </div>

      {/* mobile swipe track */}
      <div className="md:hidden">
        <div ref={track} onScroll={onScroll} className="-mx-4 flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {images.map((img, n) => (
            <div key={img.url} className="relative aspect-[4/5] w-full shrink-0 snap-center bg-mist/60">
              <Image src={img.url} alt={img.alt || title} fill priority={n === 0} sizes="100vw" className="object-cover" />
            </div>
          ))}
          {video && <video src={video} controls playsInline className="aspect-[4/5] w-full shrink-0 snap-center bg-black object-cover" />}
        </div>
        {images.length > 1 && (
          <div className="mt-3 flex justify-center gap-1.5" aria-hidden>
            {images.map((img, n) => (
              <span key={img.url} className={`h-px transition-all duration-300 ${n === active ? 'w-8 bg-accent-deep' : 'w-4 bg-ink/25'}`} />
            ))}
          </div>
        )}
      </div>
      {video && <video src={video} controls playsInline className="mt-4 hidden aspect-video w-full bg-black md:col-start-2 md:block" />}
    </div>
  );
}
