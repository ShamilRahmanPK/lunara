/**
 * Turns what the owner types into a proper Instagram link.
 * Accepts "@lunara", "lunara", "instagram.com/lunara", "www.instagram.com/lunara/" or a full https link.
 * Returns null when it does not look like an Instagram address. An empty string stays empty (no link).
 */
export function normalizeInstagram(input: string): string | null {
  const v = input.trim();
  if (!v) return '';
  const full = /^https?:\/\//i.test(v) ? v : null;
  if (full) {
    try {
      const host = new URL(full).hostname.toLowerCase().replace(/^www\./, '');
      return host === 'instagram.com' || host === 'instagr.am' ? full : null;
    } catch {
      return null;
    }
  }
  const handle = v.replace(/^@/, '').replace(/^(www\.)?instagram\.com\//i, '').replace(/[/?#].*$/, '');
  return /^[A-Za-z0-9._]{1,30}$/.test(handle) ? `https://www.instagram.com/${handle}` : null;
}
