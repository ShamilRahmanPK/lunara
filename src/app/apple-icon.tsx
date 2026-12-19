import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

/** iPhone home-screen icon (iOS rounds the corners itself, so this is a full square). */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgb(12,36,32)' }}>
        <svg width="124" height="124" viewBox="0 0 44 44">
          <path d="M30 6a17 17 0 1 0 8 26A14 14 0 0 1 30 6z" fill="rgb(201,164,106)" />
        </svg>
      </div>
    ),
    size,
  );
}
