import type { MetadataRoute } from 'next';
import { site, siteUrl } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/experience', '/about', '/contact', ...site.projects.map(p => `/work/${p.id}`)].map(path => ({ url: siteUrl + path }));
}
