import type { Config } from 'tailwindcss';

const c = (v: string) => `rgb(var(--${v}) / <alpha-value>)`;

export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { brand: c('brand'), 'brand-deep': c('brand-deep'), accent: c('accent'), 'accent-deep': c('accent-deep'), surface: c('surface'), ink: c('ink'), mist: c('mist'), blush: c('blush') },
      fontFamily: { display: ['var(--font-display)', 'Georgia', 'serif'], body: ['var(--font-body)', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
} satisfies Config;
