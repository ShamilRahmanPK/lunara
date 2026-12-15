import { describe, expect, it } from 'vitest';
import imageLoader, { cloudinaryUrl } from './image-loader';

const url = 'https://res.cloudinary.com/demo/image/upload/v1712345678/lunara/products/abc.jpg';

describe('image loader', () => {
  it('adds auto format, auto quality and the requested width for Cloudinary images', () => {
    expect(imageLoader({ src: url, width: 640 })).toBe('https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_640/v1712345678/lunara/products/abc.jpg');
  });
  it('uses an explicit quality when next/image passes one', () => {
    expect(cloudinaryUrl(url, 384, 80)).toContain('f_auto,q_80,c_limit,w_384/');
  });
  it('leaves local and non-Cloudinary images alone apart from a width hint', () => {
    expect(imageLoader({ src: '/dummy/x.svg', width: 256 })).toBe('/dummy/x.svg?w=256');
    expect(cloudinaryUrl('https://example.com/a.jpg', 100)).toBeNull();
  });
});
