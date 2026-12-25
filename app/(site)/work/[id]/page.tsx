import type { Metadata } from 'next';
import { site } from '@/lib/site';

export const dynamicParams = false;
export const generateStaticParams = () => site.projects.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: PageProps<'/work/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const project = site.projects.find(p => p.id === id);
  return { title: project?.title, description: project?.tagline, alternates: { canonical: `/work/${id}` } };
}

/** Drawn by the layout. */
export default function Page() {
  return null;
}
