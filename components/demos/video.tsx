'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { paintHills } from '@/lib/art';

const QUALITY = [
  { below: 1, name: 'Very slow', pixels: 48, label: '240p' },
  { below: 3, name: 'Slow', pixels: 96, label: '480p' },
  { below: 8, name: 'Good', pixels: 240, label: '720p' },
  { below: Infinity, name: 'Fast', pixels: 960, label: '1080p' },
];

/** The visitor's own speed, where the browser shares it (Network Information API). */
const connection = () => (navigator as Navigator & { connection?: EventTarget & { downlink?: number } }).connection;
const subscribe = (notify: () => void) => {
  const c = connection();
  c?.addEventListener('change', notify);
  return () => c?.removeEventListener('change', notify);
};
const readSpeed = () => {
  const mbps = connection()?.downlink;
  return mbps ? Math.min(12, Math.max(0.5, Math.round(mbps * 2) / 2)) : null;
};

export function VideoDemo() {
  const own = useSyncExternalStore(subscribe, readSpeed, () => null);
  const [picked, setPicked] = useState<number | null>(null);
  const speed = picked ?? own ?? 2;
  const quality = QUALITY.find(q => speed < q.below)!;
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current, ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    el.width = quality.pixels;
    el.height = quality.pixels / 2;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const frame = (now: number) => {
      paintHills(ctx, el.width, el.height, calm ? 0 : now / 1000);
      if (!calm) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [quality.pixels]);

  return <>
    <canvas ref={canvas} className="scene" role="img" aria-label="Sample video scene" />
    <div className="row apart">
      <p className="lead" role="status">{quality.name} network: serving {quality.label}</p>
      <a href="https://intellishare.ai/" target="_blank" rel="noopener noreferrer">Open intellishare.ai</a>
    </div>
    <label className="muted">Network speed: {speed} Mbps{picked === null && own !== null ? ', from your own connection' : ''}
      <input type="range" min={0.5} max={12} step={0.5} value={speed} onChange={e => setPicked(Number(e.target.value))} />
    </label>
  </>;
}
