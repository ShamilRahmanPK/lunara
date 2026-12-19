/**
 * next/image loader. Cloudinary photos are resized and converted on Cloudinary's side
 * (f_auto = WebP/AVIF when the browser supports it, q_auto = smart compression, w_<size> = right-sized),
 * so a 4 MB phone photo reaches a customer as a ~40 KB image.
 */
const CLOUDINARY = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/(?:image|video)\/upload\/)(.+)$/;

export function cloudinaryUrl(src: string, width: number, quality?: number | 'auto'): string | null {
  const m = CLOUDINARY.exec(src);
  if (!m) return null;
  const q = typeof quality === 'number' ? `q_${quality}` : 'q_auto';
  return `${m[1]}f_auto,${q},c_limit,w_${width}/${m[2]}`;
}

/** A link-preview picture (WhatsApp, Facebook): a small JPEG at 1200x630, however big the original upload was. */
export function previewImage(src: string): string {
  const m = CLOUDINARY.exec(src);
  return m ? `${m[1]}f_jpg,q_auto:good,c_fill,g_auto,w_1200,h_630/${m[2]}` : src;
}

export default function imageLoader({ src, width, quality }: { src: string; width: number; quality?: number }): string {
  return cloudinaryUrl(src, width, quality) ?? `${src}${src.includes('?') ? '&' : '?'}w=${width}`;
}

/**
 * Phone recordings are often .mov (HEVC), which many Android phones and browsers cannot play.
 * Cloudinary converts on the fly: an H.264 mp4 that plays everywhere, plus a still frame to show before play.
 * Other URLs are returned unchanged.
 */
export function videoSources(url: string): { src: string; poster?: string } {
  const marker = '/video/upload/';
  if (!url.includes('res.cloudinary.com') || !url.includes(marker)) return { src: url };
  const [head, tail] = url.split(marker) as [string, string];
  const base = tail.replace(/\.[a-z0-9]+$/i, '');
  return {
    src: `${head}${marker}f_mp4,vc_h264,q_auto/${base}.mp4`,
    poster: `${head}${marker}so_0,f_jpg,q_auto,w_800/${base}.jpg`,
  };
}
