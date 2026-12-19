import { ImageResponse } from 'next/og';

export const size = { width: 64, height: 64 };
export const contentType = 'image/png';

/** Browser tab icon: a gold crescent moon on deep green. */
export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgb(12,36,32)', borderRadius: 14 }}>
        <svg width="44" height="44" viewBox="0 0 44 44">
          <path d="M30 6a17 17 0 1 0 8 26A14 14 0 0 1 30 6z" fill="rgb(201,164,106)" />
        </svg>
      </div>
    ),
    size,
  );
}
