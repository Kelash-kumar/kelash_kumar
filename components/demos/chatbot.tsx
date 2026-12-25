'use client';

import { useEffect, useState } from 'react';

interface Question { ask: string; doc: number | null; answer: string }
interface Brand { name: string; docs: { title: string; text: string }[]; questions: Question[] }

const HANDOFF = "I don't have that information, so I'm passing you to a person.";

const BRANDS: Brand[] = [
  {
    name: 'Harbor Cafe',
    docs: [
      { title: 'Hours', text: 'Open 8 am to 10 pm, every day.' },
      { title: 'Menu', text: 'Vegan breakfast is served all day.' },
      { title: 'Delivery', text: 'Free delivery within 5 km.' },
      { title: 'Booking', text: 'Tables for 6 or more need a booking.' },
    ],
    questions: [
      { ask: 'Do you have vegan food?', doc: 1, answer: 'Yes, vegan breakfast is served all day.' },
      { ask: 'Do you deliver?', doc: 2, answer: 'Yes. Delivery is free within 5 km.' },
      { ask: 'Can I get a refund?', doc: null, answer: HANDOFF },
    ],
  },
  {
    name: 'North Gym',
    docs: [
      { title: 'Trial', text: 'First week is free for new members.' },
      { title: 'Classes', text: 'Yoga runs on Monday and Thursday.' },
      { title: 'Parking', text: 'Two hours of free parking.' },
      { title: 'Pause', text: 'Memberships can pause for 60 days.' },
    ],
    questions: [
      { ask: 'When is yoga?', doc: 1, answer: 'Yoga runs on Monday and Thursday.' },
      { ask: 'Can I pause my plan?', doc: 3, answer: 'Yes, for up to 60 days.' },
      { ask: 'Do you have a pool?', doc: null, answer: HANDOFF },
    ],
  },
];

const SCAN_MS = 170;

/** Ask a question and watch retrieval: every document is checked, the match lights up, the answer cites it. */
export function ChatbotDemo() {
  const [brandIndex, setBrandIndex] = useState(0);
  const [question, setQuestion] = useState<Question | null>(null);
  const [step, setStep] = useState(0); // documents checked so far; one more step shows the answer
  const brand = BRANDS[brandIndex];
  const done = step > brand.docs.length;

  useEffect(() => {
    if (!question || done) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(() => setStep(s => s + 1), calm ? 0 : step === brand.docs.length ? 350 : SCAN_MS);
    return () => clearTimeout(timer);
  }, [question, step, done, brand.docs.length]);

  const ask = (q: Question) => { setQuestion(q); setStep(0); };

  return <>
    <div className="row">
      {BRANDS.map((b, i) => (
        <button key={b.name} type="button" className="ctl" aria-pressed={i === brandIndex} onClick={() => { setBrandIndex(i); setQuestion(null); setStep(0); }}>{b.name}</button>
      ))}
      <span className="muted">Each brand only sees its own knowledge</span>
    </div>
    <div className="docs">
      {brand.docs.map((d, i) => (
        <div key={d.title} className={!question ? undefined : step <= i ? 'scan' : step >= brand.docs.length && question.doc === i ? 'hit' : undefined}>
          <b>{d.title}</b>{d.text}
        </div>
      ))}
    </div>
    <div className="chat" aria-live="polite">
      {question
        ? <p key={question.ask} className="me">{question.ask}</p>
        : <p key={brand.name}>Hi, this is {brand.name}. Pick a question below.</p>}
      {question && done && (
        <p key={`${question.ask}-answer`}>{question.answer}<small>{question.doc === null ? 'Handed to the team inbox' : `Source: ${brand.docs[question.doc].title}`}</small></p>
      )}
    </div>
    <div className="row">{brand.questions.map(q => <button key={q.ask} type="button" className="ctl" onClick={() => ask(q)}>{q.ask}</button>)}</div>
  </>;
}
