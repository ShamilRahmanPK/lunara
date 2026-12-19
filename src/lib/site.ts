const raw = process.env.NEXT_PUBLIC_SITE_URL;

// In production a missing address would put "localhost" into every WhatsApp message and the sitemap, so refuse to start.
// During `next build` on a machine without the variable this fails with a clear message instead of shipping dead links.
if (!raw && process.env.NODE_ENV === 'production') {
  throw new Error('NEXT_PUBLIC_SITE_URL is not set. Set it to the shop address, for example https://lunara.in');
}

export const siteUrl = (raw ?? 'http://localhost:3000').replace(/\/$/, '');
