import type { Model } from 'mongoose';

export function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'item'
  );
}

/** Server-side unique slug: "gold-hoops", "gold-hoops-2", ... */
export async function uniqueSlug(model: Pick<Model<{ slug: string }>, 'exists'>, title: string): Promise<string> {
  const base = slugify(title);
  let slug = base;
  for (let n = 2; await model.exists({ slug }); n++) slug = `${base}-${n}`;
  return slug;
}
