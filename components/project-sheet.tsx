'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type ComponentType } from 'react';
import type { Project, ProjectId, Screen } from '@/lib/types';
import { ChatbotDemo } from './demos/chatbot';
import { MarketDemo } from './demos/market';
import { SyncDemo } from './demos/sync';
import { VideoDemo } from './demos/video';

const DEMOS: Record<ProjectId, { Demo: ComponentType; note: string }> = {
  'ai-chatbot-platform': { Demo: ChatbotDemo, note: 'A model of the RAG flow with two made-up brands. No AI provider is called here.' },
  'stayshare-crm': { Demo: SyncDemo, note: 'A model of the two-way sync with sample bookings. Turn the external CRM off, book some days, then turn it back on.' },
  'nse-trading-platform': { Demo: MarketDemo, note: 'Random sample numbers, not real market data and not trading advice.' },
  'intellishare-website': { Demo: VideoDemo, note: 'A model of adaptive video. The real site also checks device and connection before it picks a quality.' },
};

/** The playable demo and, where there are any, the real screens. */
function Play({ Demo, note, screens }: { Demo: ComponentType; note: string; screens: Screen[] }) {
  const [showScreens, setShowScreens] = useState(false);
  return (
    <div className="play">
      {screens.length > 0 && (
        <div className="row views">
          <button type="button" className="ctl" aria-pressed={!showScreens} onClick={() => setShowScreens(false)}>Try it</button>
          <button type="button" className="ctl" aria-pressed={showScreens} onClick={() => setShowScreens(true)}>Real screens</button>
        </div>
      )}
      {showScreens
        ? <div className="screens">{screens.map(s => (
            <figure key={s.src}>
              <Image src={s.src} width={s.width} height={s.height} alt={s.alt} sizes="(max-width: 860px) 94vw, 62vw" />
              <figcaption>{s.alt}</figcaption>
            </figure>
          ))}</div>
        : <><div className="demo"><Demo /></div><p className="note">{note}</p></>}
    </div>
  );
}

/** Long enough for the camera to fly into the panel first. */
const FLIGHT_MS = 480;

export function ProjectSheet({ project, onClose, onNext }: { project?: Project; onClose: () => void; onNext: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = project?.id;

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (!id) { el.close(); return; }
    if (el.open) { void el.scrollTo(0, 0); return; } // newer browsers return a promise, which must not become the cleanup
    const timer = setTimeout(() => el.showModal(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : FLIGHT_MS);
    return () => clearTimeout(timer);
  }, [id]);

  const view = id && DEMOS[id];
  return (
    <dialog ref={dialog} className="sheet" aria-labelledby="sheet-title" onCancel={e => { e.preventDefault(); onClose(); }}
      onClose={() => { if (project) onClose(); /* the browser may close it without asking first */ }}>
      {project && view && <>
        <div className="side">
          <div><h2 id="sheet-title">{project.title}</h2><p className="line">{project.tagline}</p></div>
          {project.metrics.length > 0 && <dl>{project.metrics.map(m => <div key={m.label}><dt>{m.label}</dt><dd>{m.value}</dd></div>)}</dl>}
          <p className="tech">{project.tech.join(', ')}</p>
          <div className="acts">
            <button type="button" className="btn" onClick={onClose}>Back to gallery</button>
            <button type="button" className="btn ghost" onClick={onNext}>Next project</button>
          </div>
        </div>
        <Play key={project.id} Demo={view.Demo} note={view.note} screens={project.screens} />
      </>}
    </dialog>
  );
}
