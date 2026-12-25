import { useEffect, useEffectEvent, type CSSProperties } from 'react';
import type { Mode, SiteData } from '@/lib/types';

export interface Shot {
  mode: Mode;
  target: number;
  word: string;
  /** Which project's colours the room takes. */
  colour: number;
  closeUp: number;
  title: string;
  text: string;
  ms: number;
}

const SKILLS = ['OpenAI API Integration', 'RAG', 'React.js', 'Next.js', 'NestJS', 'Redis', 'Docker'];

/** The film, cut from the same data as the pages: projects, numbers, skills, then an invitation. */
export function makeShots({ name, title, projects, stats, about }: SiteData): Shot[] {
  const skills = about.flatMap(step => step.groups.flatMap(g => g.picks)).filter((p, i, all) => SKILLS.includes(p.label) && all.findIndex(q => q.label === p.label) === i);
  return [
    { mode: 'about', target: 0, word: name.split(' ')[0].toUpperCase(), colour: 0, closeUp: 0, title: name, text: title, ms: 2600 },
    ...projects.flatMap((p, i): Shot[] => {
      const shot = { mode: 'work' as const, target: i, word: p.look.word, colour: i, title: p.title, text: p.tagline };
      return [{ ...shot, closeUp: 0, ms: 1700 }, { ...shot, closeUp: 0.62, ms: 2300 }];
    }),
    ...stats.map((s, i): Shot => ({ mode: 'experience', target: i, word: s.word, colour: i, closeUp: 0, title: s.title, text: s.proof, ms: 1900 })),
    ...skills.map((s, i): Shot => ({ mode: 'about', target: 2, word: s.word, colour: i, closeUp: 0, title: s.title, text: s.text, ms: 950 })),
    { mode: 'contact', target: 0, word: 'HELLO', colour: 0, closeUp: 0, title: 'Your turn.', text: 'Try the projects yourself, or write to me.', ms: 0 },
  ];
}

export const lengthOf = (shots: Shot[]) => shots.reduce((sum, s) => sum + s.ms, 0);

interface Props { shots: Shot[]; index: number; onNext: () => void; onSkip: () => void; onWork: () => void; onContact: () => void }

/** Black bars, captions and the clock of the film. The pictures are the live 3D room behind it. */
export function Tour({ shots, index, onNext, onSkip, onWork, onContact }: Props) {
  const shot = shots[index], last = index === shots.length - 1;
  const total = lengthOf(shots), before = lengthOf(shots.slice(0, index));
  const next = useEffectEvent(onNext);
  useEffect(() => {
    if (last) return;
    const timer = setTimeout(() => next(), shot.ms);
    return () => clearTimeout(timer);
  }, [index, last, shot.ms]);

  return (
    <section className="tour" aria-label="Tour">
      <div className="tour-top"><button type="button" autoFocus onClick={onSkip}>{last ? 'Close' : 'Skip tour'}</button></div>
      <div className="tour-bottom">
        <div className="tour-text" key={shot.title} aria-live="polite"><h1>{shot.title}</h1><p>{shot.text}</p></div>
        {last && (
          <div className="acts">
            <button type="button" className="btn" onClick={onWork}>Try the projects</button>
            <button type="button" className="btn ghost" onClick={onContact}>Write to me</button>
          </div>
        )}
        <i key={index} className="tour-clock" style={{ '--from': before / total, '--to': (before + shot.ms) / total, animationDuration: `${shot.ms}ms` } as CSSProperties} />
      </div>
    </section>
  );
}
