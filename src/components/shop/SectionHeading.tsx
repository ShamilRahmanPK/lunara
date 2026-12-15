import Link from 'next/link';

export function SectionHeading({ title, note, href, linkText }: { title: string; note?: string; href?: string; linkText?: string }) {
  return (
    <div className="mb-7 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-3xl leading-tight md:text-4xl">{title}</h2>
        {note && <p className="mt-2 max-w-md text-[15px] leading-relaxed text-ink/65">{note}</p>}
      </div>
      {href && (
        <Link href={href} className="link-draw shrink-0 pb-1 text-sm text-accent-deep">
          {linkText ?? 'See all'}
        </Link>
      )}
    </div>
  );
}
