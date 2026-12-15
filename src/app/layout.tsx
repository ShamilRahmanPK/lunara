import type { Metadata } from 'next';
import { Gilda_Display, Jost } from 'next/font/google';
import { siteUrl } from '@/lib/site';
import './globals.css';

const display = Gilda_Display({ subsets: ['latin'], weight: '400', variable: '--font-display', display: 'swap' });
const body = Jost({ subsets: ['latin'], variable: '--font-body', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'Lunara', template: '%s' },
  description: 'Earrings, chains, bangles and more from our family jewellery shop in Kerala.' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
