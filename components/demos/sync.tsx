'use client';

import { useEffect, useReducer } from 'react';

interface State { online: boolean; ours: boolean[]; theirs: boolean[]; queue: number[] }
type Action = { type: 'toggle'; day: number } | { type: 'power' } | { type: 'deliver' };

const DAYS = 21;
const booked = Array.from({ length: DAYS }, (_, i) => [2, 3, 9, 16].includes(i));
const START: State = { online: true, ours: booked, theirs: booked, queue: [] };

/** Changes are saved here first and queued; the queue only empties while the other system answers. */
function reduce(s: State, a: Action): State {
  switch (a.type) {
    case 'power':
      return { ...s, online: !s.online };
    case 'toggle':
      return { ...s, ours: s.ours.map((v, i) => (i === a.day ? !v : v)), queue: s.queue.includes(a.day) ? s.queue : [...s.queue, a.day] };
    case 'deliver': {
      const [day, ...queue] = s.queue;
      if (!s.online || day === undefined) return s;
      return { ...s, theirs: s.theirs.map((v, i) => (i === day ? s.ours[i] : v)), queue };
    }
  }
}

export function SyncDemo() {
  const [{ online, ours, theirs, queue }, send] = useReducer(reduce, START);
  const waiting = queue.length;

  useEffect(() => {
    if (!online || !waiting) return;
    const timer = setTimeout(() => send({ type: 'deliver' }), 320);
    return () => clearTimeout(timer);
  }, [online, waiting]);

  return <>
    <div className="row">
      <button type="button" className="ctl" aria-pressed={!online} onClick={() => send({ type: 'power' })}>Turn external CRM {online ? 'off' : 'on'}</button>
      <span className="muted" role="status">{!online ? 'External CRM is down. Nothing is lost.' : waiting ? 'Sending queued changes' : 'Both systems match'}</span>
    </div>
    <div className={online ? 'sync' : 'sync down'}>
      <div>
        <h3>StayShare</h3>
        <div className="cal">
          {ours.map((on, i) => (
            <button key={i} type="button" aria-label={`Day ${i + 1}`} aria-pressed={on} className={queue.includes(i) ? 'wait' : on ? 'on' : undefined} onClick={() => send({ type: 'toggle', day: i })} />
          ))}
        </div>
      </div>
      <div className="pipe"><b>{waiting}</b><span>waiting</span><i /></div>
      <div className="ext">
        <h3>External CRM</h3>
        <div className="cal">{theirs.map((on, i) => <span key={i} className={on ? 'on' : undefined} />)}</div>
      </div>
    </div>
    <p className="muted">Click any day to book or cancel it. Solid is saved, colour is waiting to sync.</p>
  </>;
}
