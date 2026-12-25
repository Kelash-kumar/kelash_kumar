import { ImageResponse } from 'next/og';
import { site } from '@/lib/site';

export const alt = `${site.name}, ${site.title}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 70, background: '#32110c', color: '#fff' }}>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontSize: 104, letterSpacing: -4 }}>{site.name}</div>
        <div style={{ fontSize: 44, color: '#ff6f59' }}>{site.title}</div>
      </div>
      <div style={{ display: 'flex', gap: 20 }}>
        {site.projects.map(p => <div key={p.id} style={{ display: 'flex', alignItems: 'flex-end', width: 250, height: 190, padding: 22, borderRadius: 20, background: p.look.lamp, color: '#0b0b0d', fontSize: 30 }}>{p.look.short}</div>)}
      </div>
    </div>,
    size,
  );
}
