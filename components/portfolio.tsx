'use client';

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { Gallery, GalleryState } from '@/lib/gallery';
import type { Mode, SiteData } from '@/lib/types';
import { About } from './about';
import { ProjectSheet } from './project-sheet';
import { lengthOf, makeShots, Tour } from './tour';

const MODES: Mode[] = ['work', 'experience', 'about', 'contact'];

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** The nearest position in the endless loop that shows item `index`. */
function nearest(from: number, index: number, length: number) {
  let step = mod(index - from, length);
  if (step > length / 2) step -= length;
  return from + step;
}

/**
 * The whole site. It lives in the root layout, so the 3D room keeps running while the address
 * changes: "/" is the gallery, "/work/<id>" an open project, the others are words made of dots.
 */
export function Portfolio({ data }: { data: SiteData }) {
  const path = usePathname();
  const router = useRouter();
  const { projects, stats, about, contact } = data;

  const openIndex = projects.findIndex(p => path === `/work/${p.id}`);
  const openProject = projects[openIndex];
  const page = MODES.find(m => path === `/${m}`) ?? 'work';

  // While the film plays, its current shot decides what the room shows. The address does not change.
  const shots = useMemo(() => makeShots(data), [data]);
  const [shotIndex, setShotIndex] = useState<number | null>(null);
  const shot = shotIndex === null ? null : shots[shotIndex];
  const mode = shot?.mode ?? page;

  const [seenPath, setSeenPath] = useState(path);
  const [work, setWork] = useState(Math.max(0, openIndex));
  const [stat, setStat] = useState(0);
  const [step, setStep] = useState(0);
  /** The chosen group and button of each About step. */
  const [picks, setPicks] = useState(() => about.map(() => ({ group: 0, item: 0 })));
  const [touched, setTouched] = useState(openIndex >= 0);
  const [visitor, setVisitor] = useState('');
  if (path !== seenPath) {
    setSeenPath(path);
    setShotIndex(null);
    if (openProject) { setWork(w => nearest(w, openIndex, projects.length)); setTouched(true); }
  }

  const projectIndex = mod(work, projects.length);
  const statIndex = mod(stat, stats.length);
  const stepIndex = mod(step, about.length);
  const chosen = picks[stepIndex];
  const project = projects[projectIndex];
  const colour = shot?.colour ?? { work: projectIndex, experience: statIndex, about: stepIndex + 1, contact: 0 }[page];
  const look = projects[colour % projects.length].look;
  const greeting = visitor.trim() ? `HI ${visitor.trim().toUpperCase()}` : 'HELLO';
  const word = shot ? shot.word : mode === 'contact' ? greeting : mode === 'about' ? about[stepIndex].groups[chosen.group].picks[chosen.item].word : mode === 'experience' ? stats[statIndex].word : touched ? look.word : data.name.split(' ')[0].toUpperCase();
  const target = shot ? shot.target : mode === 'work' ? work : mode === 'experience' ? stat : mode === 'about' ? step : 0;

  const travel = useCallback((next: number) => {
    if (shot) return;
    if (mode === 'work') { setWork(next); setTouched(true); }
    if (mode === 'experience') setStat(next);
    if (mode === 'about') setStep(next);
  }, [mode, shot]);

  /** Scrolling reads like one page: every project, every number, every part of About, then contact. */
  const pages = [
    { path: '/', length: projects.length, current: projectIndex, show: (i: number) => { setWork(i); setTouched(true); } },
    { path: '/experience', length: stats.length, current: statIndex, show: setStat },
    { path: '/about', length: about.length, current: stepIndex, show: setStep },
    { path: '/contact', length: 1, current: 0, show: () => {} },
  ];
  const scroll = (direction: 1 | -1) => {
    if (shot) return;
    const at = MODES.indexOf(mode), next = pages[at].current + direction;
    if (next >= 0 && next < pages[at].length) return travel(target + direction);
    const neighbour = pages[at + direction];
    if (!neighbour) return;
    neighbour.show(direction > 0 ? 0 : neighbour.length - 1);
    router.push(neighbour.path);
  };

  // ── 3D room ───────────────────────────────────────────────────────────
  const canvas = useRef<HTMLCanvasElement>(null);
  const gallery = useRef<Gallery | null>(null);
  const state: GalleryState = { mode, target, word, room: look.room, lamp: look.lamp, open: Boolean(openProject), closeUp: shot?.closeUp ?? 0 };
  const latest = useEffectEvent(() => state);
  const onTravel = useEffectEvent(travel);
  const onScroll = useEffectEvent(scroll);
  const onOpen = useEffectEvent(() => { if (!shot) router.push(`/work/${project.id}`); });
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

  const { room, lamp } = look, open = Boolean(openProject), closeUp = shot?.closeUp ?? 0;
  useEffect(() => { gallery.current?.update({ mode, target, word, room, lamp, open, closeUp }); }, [mode, target, word, room, lamp, open, closeUp]);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (shot && e.key === 'Escape') return setShotIndex(null);
    if (open || e.altKey || e.ctrlKey || e.metaKey || e.target instanceof HTMLInputElement) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') travel(target + 1);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') travel(target - 1);
  });
  useEffect(() => {
    const listen = (e: KeyboardEvent) => onKey(e);
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);

  // ── Page ──────────────────────────────────────────────────────────────
  const names = mode === 'work' ? projects.map(p => p.look.short) : mode === 'experience' ? stats.map(s => s.short) : mode === 'about' ? about.map(a => a.short) : [];
  const current = pages[MODES.indexOf(mode)].current;

  return (
    <div className="site" data-open={open || undefined} data-tour={shot ? true : undefined} style={{ '--room': look.room, '--lamp': look.lamp } as CSSProperties}>
      <canvas ref={canvas} className="room" aria-hidden="true" />
      <div className="shell" inert={shot !== null}>
        <header>
          <p className="name">{data.name.split(' ')[0]} <b>{data.name.split(' ').slice(1).join(' ')}</b> <span>{data.title}</span></p>
          <nav aria-label="Main">
            <Link href="/" aria-current={mode === 'work' ? 'page' : undefined}>Work</Link>
            <Link href="/experience" aria-current={mode === 'experience' ? 'page' : undefined}>Experience</Link>
            <Link href="/about" aria-current={mode === 'about' ? 'page' : undefined}>About</Link>
            <Link href="/contact" aria-current={mode === 'contact' ? 'page' : undefined}>Contact</Link>
          </nav>
        </header>
        <main>
          <div className="now" aria-live="polite">
            {mode === 'work' && <>
              <h1 key={project.id}>{project.title}</h1>
              <p key={project.id + 'line'}>{project.tagline}</p>
              <div><Link className="btn" href={`/work/${project.id}`}>{project.look.action}</Link><button type="button" className="btn ghost" onClick={() => setShotIndex(0)}>
                <svg viewBox="0 0 12 14" width="12" height="14" aria-hidden="true"><path d="M0 0l12 7-12 7z" fill="currentColor" /></svg>Watch the {Math.round(lengthOf(shots) / 1000)}s tour
              </button></div>
            </>}
            {mode === 'experience' && <>
              <h1 key={statIndex}>{stats[statIndex].title}</h1>
              <p key={`line${statIndex}`}>{stats[statIndex].proof}</p>
              <div><button type="button" className="btn" onClick={() => travel(stat + 1)}>Next number</button></div>
            </>}
            {mode === 'about' && (
              <About key={stepIndex} step={about[stepIndex]} chosen={chosen} onChoose={next => setPicks(all => all.map((p, i) => (i === stepIndex ? next : p)))} />
            )}
            {mode === 'contact' && <>
              <h1>{contact.heading}</h1>
              <p>Available for companies and individual clients.</p>
              <div className="hello">
                <input value={visitor} onChange={e => setVisitor(e.target.value)} maxLength={12} placeholder="Type your name" aria-label="Type your name and the dots will spell it" autoComplete="off" spellCheck={false} />
              </div>
              <div>
                <a className="btn" href={`mailto:${contact.email}${visitor.trim() ? `?subject=${encodeURIComponent(`Hello from ${visitor.trim()}`)}` : ''}`}>{contact.email}</a>
                {contact.phone && <a href={contact.phone.href}>{contact.phone.display}</a>}
                {contact.links.map(l => <a key={l.name} href={l.url} target="_blank" rel="noopener noreferrer">{l.name}</a>)}
              </div>
            </>}
          </div>
          {names.length > 0 && (
            <nav className="index" aria-label={{ work: 'Projects', experience: 'Numbers', about: 'About', contact: 'Contact' }[mode]}>
              {names.map((name, i) => (
                <button key={name} type="button" aria-label={name} aria-current={i === current} onClick={() => travel(nearest(target, i, names.length))}>{name}</button>
              ))}
            </nav>
          )}
        </main>
      </div>
      {shot && shotIndex !== null && (
        <Tour shots={shots} index={shotIndex} onNext={() => setShotIndex(shotIndex + 1)} onSkip={() => setShotIndex(null)}
          onWork={() => { setShotIndex(null); router.push('/'); }} onContact={() => { setShotIndex(null); router.push('/contact'); }} />
      )}
      <ProjectSheet
        project={openProject}
        onClose={() => router.push('/')}
        onNext={() => router.push(`/work/${projects[mod(openIndex + 1, projects.length)].id}`)}
      />
    </div>
  );
}
