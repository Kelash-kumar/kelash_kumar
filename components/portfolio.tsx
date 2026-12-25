'use client';

import { useCallback, useEffect, useEffectEvent, useRef, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { Gallery, GalleryState } from '@/lib/gallery';
import type { Mode, SiteData } from '@/lib/types';
import { ProjectSheet } from './project-sheet';

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** The nearest position in the endless loop that shows item `index`. */
function nearest(from: number, index: number, length: number) {
  let step = mod(index - from, length);
  if (step > length / 2) step -= length;
  return from + step;
}

/**
 * The whole site. It lives in the root layout, so the 3D room keeps running while the address
 * changes: "/" is the gallery, "/work/<id>" an open project, "/experience" and "/contact" the words.
 */
export function Portfolio({ data }: { data: SiteData }) {
  const path = usePathname();
  const router = useRouter();
  const { projects, stats, contact } = data;

  const openIndex = projects.findIndex(p => path === `/work/${p.id}`);
  const openProject = projects[openIndex];
  const mode: Mode = path === '/experience' ? 'experience' : path === '/contact' ? 'contact' : 'work';

  const [seenPath, setSeenPath] = useState(path);
  const [work, setWork] = useState(Math.max(0, openIndex));
  const [stat, setStat] = useState(0);
  const [touched, setTouched] = useState(openIndex >= 0);
  if (path !== seenPath) {
    setSeenPath(path);
    if (openProject) { setWork(w => nearest(w, openIndex, projects.length)); setTouched(true); }
  }

  const projectIndex = mod(work, projects.length);
  const statIndex = mod(stat, stats.length);
  const project = projects[projectIndex];
  const look = mode === 'work' ? project.look : projects[mode === 'experience' ? statIndex % projects.length : 0].look;
  const word = mode === 'contact' ? 'HELLO' : mode === 'experience' ? stats[statIndex].word : touched ? look.word : data.name.split(' ')[0].toUpperCase();
  const target = mode === 'work' ? work : mode === 'experience' ? stat : 0;

  const travel = useCallback((next: number) => {
    if (mode === 'work') { setWork(next); setTouched(true); }
    if (mode === 'experience') setStat(next);
  }, [mode]);

  /** Scrolling reads like one page: every project, then every number, then contact. */
  const scroll = (direction: 1 | -1) => {
    if (mode === 'work') {
      const next = projectIndex + direction;
      if (next >= 0 && next < projects.length) travel(work + direction);
      else if (direction > 0) { setStat(0); router.push('/experience'); }
    } else if (mode === 'experience') {
      const next = statIndex + direction;
      if (next >= 0 && next < stats.length) travel(stat + direction);
      else if (direction > 0) router.push('/contact');
      else { setWork(projects.length - 1); setTouched(true); router.push('/'); }
    } else if (direction < 0) { setStat(stats.length - 1); router.push('/experience'); }
  };

  // ── 3D room ───────────────────────────────────────────────────────────
  const canvas = useRef<HTMLCanvasElement>(null);
  const gallery = useRef<Gallery | null>(null);
  const state: GalleryState = { mode, target, word, room: look.room, lamp: look.lamp, open: Boolean(openProject) };
  const latest = useEffectEvent(() => state);
  const onTravel = useEffectEvent(travel);
  const onScroll = useEffectEvent(scroll);
  const onOpen = useEffectEvent(() => router.push(`/work/${project.id}`));
  const panels = useEffectEvent(() => projects.map(({ id, panel, look: { lamp: color } }) => ({ id, panel, lamp: color })));

  useEffect(() => {
    let gone = false;
    import('@/lib/gallery').then(({ createGallery }) => {
      if (gone || !canvas.current) return;
      gallery.current = createGallery({
        canvas: canvas.current,
        projects: panels(),
        fontFamily: getComputedStyle(document.body).fontFamily,
        calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
        state: latest(),
        onTravel: next => onTravel(next),
        onScroll: direction => onScroll(direction),
        onOpen: () => onOpen(),
      });
    }).catch((error: unknown) => console.warn('3D is not available. The page works without it.', error));
    return () => { gone = true; gallery.current?.dispose(); gallery.current = null; };
  }, []);

  const { room, lamp } = look, open = Boolean(openProject);
  useEffect(() => { gallery.current?.update({ mode, target, word, room, lamp, open }); }, [mode, target, word, room, lamp, open]);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (open || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') travel(target + 1);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') travel(target - 1);
  });
  useEffect(() => {
    const listen = (e: KeyboardEvent) => onKey(e);
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);

  // ── Page ──────────────────────────────────────────────────────────────
  const names = mode === 'work' ? projects.map(p => p.look.short) : mode === 'experience' ? stats.map(s => s.short) : [];
  const current = mode === 'work' ? projectIndex : statIndex;

  return (
    <div className="site" data-open={open || undefined} style={{ '--room': look.room, '--lamp': look.lamp } as CSSProperties}>
      <canvas ref={canvas} className="room" aria-hidden="true" />
      <div className="shell">
        <header>
          <p className="name">{data.name} <span>{data.title}</span></p>
          <nav aria-label="Main">
            <Link href="/" aria-current={mode === 'work' ? 'page' : undefined}>Work</Link>
            <Link href="/experience" aria-current={mode === 'experience' ? 'page' : undefined}>Experience</Link>
            <Link href="/contact" aria-current={mode === 'contact' ? 'page' : undefined}>Contact</Link>
          </nav>
        </header>
        <main>
          <div className="now" aria-live="polite">
            {mode === 'work' && <>
              <h1 key={project.id}>{project.title}</h1>
              <p key={project.id + 'line'}>{project.tagline}</p>
              <div><Link className="btn" href={`/work/${project.id}`}>{project.look.action}</Link></div>
            </>}
            {mode === 'experience' && <>
              <h1 key={statIndex}>{stats[statIndex].title}</h1>
              <p key={`line${statIndex}`}>{stats[statIndex].proof}</p>
              <div><button type="button" className="btn" onClick={() => travel(stat + 1)}>Next number</button></div>
            </>}
            {mode === 'contact' && <>
              <h1>{contact.heading}</h1>
              <p>Available for companies and individual clients.</p>
              <div>
                <a className="btn" href={`mailto:${contact.email}`}>{contact.email}</a>
                {contact.phone && <a href={contact.phone.href}>{contact.phone.display}</a>}
                {contact.links.map(l => <a key={l.name} href={l.url} target="_blank" rel="noopener noreferrer">{l.name}</a>)}
              </div>
            </>}
          </div>
          {names.length > 0 && (
            <nav className="index" aria-label={mode === 'work' ? 'Projects' : 'Numbers'}>
              {names.map((name, i) => (
                <button key={name} type="button" aria-label={name} aria-current={i === current} onClick={() => travel(nearest(target, i, names.length))}>{name}</button>
              ))}
            </nav>
          )}
        </main>
      </div>
      <ProjectSheet
        project={openProject}
        onClose={() => router.push('/')}
        onNext={() => router.push(`/work/${projects[mod(openIndex + 1, projects.length)].id}`)}
      />
    </div>
  );
}
