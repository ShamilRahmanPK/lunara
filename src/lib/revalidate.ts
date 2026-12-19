import { revalidatePath } from 'next/cache';

/**
 * Called after admin saves so the whole storefront goes live within seconds.
 * The layout (announcement bar, footer, WhatsApp number) is on every page, so everything under it is refreshed.
 */
export function revalidateStorefront() {
  revalidatePath('/', 'layout');
}
