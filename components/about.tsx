import Link from 'next/link';
import type { AboutStep } from '@/lib/types';

interface Choice { group: number; item: number }

/** One part of the About section. Every button changes the text here and the word the dots spell. */
export function About({ step, chosen, onChoose }: { step: AboutStep; chosen: Choice; onChoose: (next: Choice) => void }) {
  const group = step.groups[chosen.group], pick = group.picks[chosen.item];
  return <>
    <h1>{pick.title}</h1>
    <p>
      {pick.text}{' '}
      {pick.link && (pick.link.href.startsWith('/')
        ? <Link href={pick.link.href}>{pick.link.label}</Link>
        : <a href={pick.link.href}>{pick.link.label}</a>)}
    </p>
    <section className="picks" aria-label={step.short}>
      {step.groups.length > 1 && (
        <div className="groups">
          {step.groups.map((g, i) => <button key={g.name} type="button" aria-pressed={i === chosen.group} onClick={() => onChoose({ group: i, item: 0 })}>{g.name}</button>)}
        </div>
      )}
      <div className="chips">
        {group.picks.map((p, i) => <button key={p.label} type="button" aria-pressed={i === chosen.item} onClick={() => onChoose({ group: chosen.group, item: i })}>{p.label}</button>)}
      </div>
    </section>
  </>;
}
