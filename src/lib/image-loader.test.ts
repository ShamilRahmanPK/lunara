import { describe, expect, it } from 'vitest';
import imageLoader, { cloudinaryUrl, videoSources } from './image-loader';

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

import { previewImage } from './image-loader';
describe('previewImage', () => {
  it('makes a small 1200x630 JPEG for Cloudinary photos and leaves other URLs alone', () => {
    expect(previewImage(url)).toBe('https://res.cloudinary.com/demo/image/upload/f_jpg,q_auto:good,c_fill,g_auto,w_1200,h_630/v1712345678/lunara/products/abc.jpg');
    expect(previewImage('/dummy/x.svg')).toBe('/dummy/x.svg');
  });
});

describe('videoSources', () => {
  it('converts a Cloudinary .mov to an H.264 mp4 with a still frame', () => {
    const r = videoSources('https://res.cloudinary.com/demo/video/upload/v123/lunara/products/clip.mov');
    expect(r.src).toBe('https://res.cloudinary.com/demo/video/upload/f_mp4,vc_h264,q_auto/v123/lunara/products/clip.mp4');
    expect(r.poster).toBe('https://res.cloudinary.com/demo/video/upload/so_0,f_jpg,q_auto,w_800/v123/lunara/products/clip.jpg');
  });
  it('leaves other addresses alone', () => {
    expect(videoSources('https://example.com/a.mp4')).toEqual({ src: 'https://example.com/a.mp4' });
  });
});
