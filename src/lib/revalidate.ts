import { revalidatePath } from 'next/cache';

/** Called after admin saves so storefront pages go live within seconds. */
export function revalidateStorefront() {
  revalidatePath('/');
  revalidatePath('/p/[slug]', 'page');
  revalidatePath('/c/[slug]', 'page');
}
