'use client';

import { useEffect, useState } from 'react';

interface Market { prices: number[]; rows: { offset: number; calls: number; puts: number }[] }

const POINTS = 80;
const OFFSETS = [-150, -100, -50, 0, 50, 100, 150];

// The first picture is the same on the server and in the browser; random moves start afterwards.
const START: Market = {
  prices: Array.from({ length: POINTS }, (_, i) => 24000 + Math.sin(i / 6) * 24 + Math.sin(i / 2.3) * 9),
  rows: OFFSETS.map((offset, i) => ({ offset, calls: 55 + 30 * Math.sin(i * 2.1), puts: 55 + 30 * Math.cos(i * 1.7) })),
};

const nudge = (v: number) => Math.min(100, Math.max(8, v + (Math.random() - 0.5) * 14));
const tick = (m: Market): Market => ({
  prices: [...m.prices.slice(1), m.prices[POINTS - 1] + (Math.random() - 0.5) * 14],
  rows: m.rows.map(r => ({ ...r, calls: nudge(r.calls), puts: nudge(r.puts) })),
});

export function MarketDemo() {
  const [market, setMarket] = useState(START);
  const [running, setRunning] = useState(true);
  const [rate, setRate] = useState(4);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => { if (!document.hidden) setMarket(tick); }, 1000 / rate);
    return () => clearInterval(timer);
  }, [running, rate]);

  const { prices, rows } = market;
  const price = prices[POINTS - 1];
  const low = Math.min(...prices), range = Math.max(...prices) - low || 1;
  const base = Math.round(price / 50) * 50;

  return <>
    <div className="row apart">
      <div className="price">{price.toFixed(2)}</div>
      <button type="button" className="ctl" onClick={() => setRunning(r => !r)}>{running ? 'Pause stream' : 'Start stream'}</button>
    </div>
    <svg className="spark" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <polyline fill="none" stroke="var(--sig)" strokeWidth="2" vectorEffect="non-scaling-stroke"
        points={prices.map((p, i) => `${((i / (POINTS - 1)) * 100).toFixed(2)},${(94 - ((p - low) / range) * 88).toFixed(2)}`).join(' ')} />
    </svg>
    <div>
      <div className="strike muted heads"><div>Calls</div><span>Strike</span><div>Puts</div></div>
      {rows.map(r => (
        <div key={r.offset} className={r.offset ? 'strike' : 'strike atm'}>
          <div><b style={{ width: `${r.calls.toFixed(1)}%` }} /></div><span>{base + r.offset}</span><div><b style={{ width: `${r.puts.toFixed(1)}%` }} /></div>
        </div>
      ))}
    </div>
    <label className="muted">Updates per second: {rate}
      <input type="range" min={1} max={20} value={rate} onChange={e => setRate(Number(e.target.value))} />
    </label>
  </>;
}
