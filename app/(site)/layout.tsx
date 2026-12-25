import type { ReactNode } from 'react';
import { Portfolio } from '@/components/portfolio';
import { site, siteUrl } from '@/lib/site';

const person = {
  '@context': 'https://schema.org', '@type': 'Person', name: site.name, jobTitle: site.title, url: siteUrl,
  sameAs: site.contact.links.map(l => l.url),
};

/** The gallery stays mounted here while the pages below only change the address and the metadata. */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, '\\u003c') }} />
    <Portfolio data={site} />
    {children}
  </>;
}
