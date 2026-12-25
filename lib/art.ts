import type { ProjectId } from './types';

export const ART_WIDTH = 1200;
export const ART_HEIGHT = 750;

type Ctx = CanvasRenderingContext2D;
type Hill = [color: string, y: number, height: number, speed: number];

const W = ART_WIDTH, H = ART_HEIGHT;

const box = (c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const dot = (c: Ctx, x: number, y: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };

const HILLS: Hill[] = [['#8b5fa8', .55, .08, .3], ['#4a3f94', .68, .1, .8], ['#1b1d57', .83, .07, 1.3]];

/** The moving landscape in the Intellishare video demo. */
export function paintHills(c: Ctx, w: number, h: number, t: number) {
  const sky = c.createLinearGradient(0, 0, 0, h * .7);
  sky.addColorStop(0, '#2b3aa8');
  sky.addColorStop(1, '#ffb28a');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  dot(c, w * .58, h * .47, h * .16, '#fff0cf');
  for (const [color, y, height, speed] of HILLS) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, h);
    for (let i = 0; i <= 50; i++) {
      const x = i / 50;
      c.lineTo(x * w, h * (y + height * Math.sin(x * 7 * speed + t * speed * .4 + y * 9) * Math.cos(x * 3 + y * 5)));
    }
    c.lineTo(w, h);
    c.fill();
  }
}

/** Panels drawn in code, for projects without a screenshot. t is in seconds, so the front panel moves. */
export function createArt(fontFamily: string): Partial<Record<ProjectId, (c: Ctx, t: number) => void>> {
  const text = (c: Ctx, s: string, x: number, y: number, size: number, fill: string, weight = 600) => { c.fillStyle = fill; c.font = `${weight} ${size}px ${fontFamily}`; c.fillText(s, x, y); };

  return {
    'nse-trading-platform'(c, t) {
      c.fillStyle = '#f5c92f'; c.fillRect(0, 0, W, H); c.fillStyle = '#e2b314'; for (let i = 1; i < 6; i++) c.fillRect(0, i * 125, W, 3);
      const v = (i: number) => Math.sin(i * .55) * 70 + Math.sin(i * .21 + 1) * 100 + Math.sin(i * 1.7) * 28, s = t * 1.1, b = Math.floor(s);
      for (let i = -1; i < 18; i++) { const k = i + b, o = 380 + v(k), e = 380 + v(k + 1), x = 40 + (i - (s - b)) * 66 + 66, up = e < o;
        c.fillStyle = '#17130a'; c.fillRect(x + 19, Math.min(o, e) - 34, 5, Math.abs(o - e) + 68); box(c, x, Math.min(o, e), 43, Math.max(14, Math.abs(o - e)), 6, up ? '#17130a' : '#fffaf0'); }
      box(c, 60, 56, 400, 150, 30, '#17130a'); text(c, (24000 + Math.round(v(s) * -2.2)).toLocaleString('en-US'), 92, 130, 72, '#f5c92f'); text(c, 'Live option chain', 94, 178, 30, '#fffaf0', 500);
      for (let i = 0; i < 5; i++) { const y = 612 + i * 25; box(c, 600 - (130 + 90 * Math.sin(i * 2 + t)), y, 130 + 90 * Math.sin(i * 2 + t), 17, 5, '#17130a'); box(c, 612, y, 140 + 100 * Math.cos(i * 1.6 + t * .8), 17, 5, '#d2452d'); }
    },
  };
}
