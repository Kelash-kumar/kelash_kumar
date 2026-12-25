import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Familjen_Grotesk } from 'next/font/google';
import { seo, site, siteUrl } from '@/lib/site';
import './globals.css';

const font = Familjen_Grotesk({ subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: seo.title, template: `%s | ${site.name}` },
  description: seo.description,
  keywords: seo.keywords,
  authors: [{ name: site.name }],
  openGraph: { type: 'website', siteName: site.name },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { themeColor: '#32110c', colorScheme: 'dark' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body className={font.className}>{children}</body></html>;
}
