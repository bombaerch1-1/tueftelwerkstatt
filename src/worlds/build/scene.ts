import type { G } from '../../core/types';
import { C, circle, ink, line, rr } from '../../core/art';
import type { Model } from './kit';

export const PAN = { x: 40, y: 122, w: 1120, h: 488 };
export const isDark = (m: Model) => m.sc === 'space' || m.sc === 'moon' || m.sc === 'night' || m.sc === 'under';
const mod = (a: number, b: number) => ((a % b) + b) % b;
function cloud(g: G, x: number, y: number, s: number) { g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(x, y, 26 * s, 0, 7); g.moveTo(x + 64 * s, y - 14 * s); g.arc(x + 32 * s, y - 14 * s, 32 * s, 0, 7); g.moveTo(x + 94 * s, y); g.arc(x + 68 * s, y, 26 * s, 0, 7); g.rect(x, y, 68 * s, 26 * s); g.fill(); }
/** Kulisse hinter dem Modell; zieht vorbei, wenn das Modell fährt oder fliegt. */
export function scenery(g: G, m: Model, t: number) {
  const { x, y, w, h } = PAN, e = (t * t) / (t + 0.4) || 0, ox = (m.go?.[0] ?? 0) * e, oy = (m.go?.[1] ?? 0) * e, k = m.sc;
  rr(g, x, y, w, h, 36); g.save(); g.clip();
  const fill = (c: string, yy = y, hh = h) => { g.fillStyle = c; g.fillRect(x, yy, w, hh); };
  if (k === 'space' || k === 'moon' || k === 'night') {
    fill('#1d3a45'); fill('rgba(104,74,155,.35)');
    if (k !== 'night') { for (let i = 0; i < 46; i++) { const r = 1.5 + (i % 3) * 1.3; circle(g, x + mod(i * 197.3 - ox * (0.1 + (i % 3) * 0.1), w), y + mod(i * 91.7 + oy * (0.2 + (i % 3) * 0.2), h), r + (Math.sin(t * 3 + i) > 0.8 ? 2 : 0), i % 5 ? C.cream : C.glow, 0); }
      circle(g, 1010, 225, 58, C.blue, 5); g.fillStyle = C.green; g.beginPath(); g.ellipse(990, 210, 26, 16, 0.5, 0, 7); g.ellipse(1030, 250, 18, 12, -0.4, 0, 7); g.fill(); }
    else { for (let i = 0; i < 7; i++) line(g, [x, y + 30 + i * 62, x + w, y + 30 + i * 62], 'rgba(255,244,220,.05)', 26); fill(C.woodD, 548, 70); fill('rgba(29,58,69,.35)', 548, 10); }
    if (k === 'moon') { fill(C.metalD, 535, 90); for (let i = 0; i < 7; i++) { const q = x + mod(i * 190 - ox, w + 200) - 100; g.fillStyle = 'rgba(29,58,69,.25)'; g.beginPath(); g.ellipse(q, 575 + (i % 3) * 12, 46, 9, 0, 0, 7); g.fill(); } line(g, [x, 535, x + w, 535], C.ink, 5); }
  } else if (k === 'under') {
    fill(C.blueD); fill('rgba(70,180,232,.45)', y, 210); for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.moveTo(150 + i * 220, y); g.lineTo(230 + i * 220, y); g.lineTo(150 + i * 190, 620); g.lineTo(20 + i * 190, 620); g.fill(); }
    fill(C.yellowD, 575, 60); for (let i = 0; i < 9; i++) { const q = x + mod(i * 143 - ox, w + 120) - 60; g.beginPath(); g.moveTo(q, 590); for (let j = 1; j < 6; j++) g.lineTo(q + Math.sin(j * 1.5 + t * 2 + i) * 9, 590 - j * (13 + (i % 3) * 7)); ink(g, null, 11, C.greenD); }
  } else if (k === 'table' || k === 'wall') {
    fill(C.paper); g.fillStyle = 'rgba(245,184,46,.13)'; for (let i = 0; i < 14; i++) g.fillRect(x + i * 90, y, 45, h); if (k === 'table') { fill(C.wood, 548, 80); fill(C.woodD, 548, 8); for (let i = 0; i < 4; i++) line(g, [x + 60 + i * 290, 582, x + 210 + i * 290, 582], 'rgba(168,113,61,.6)', 4); }
  } else {
    fill(C.sky); if (!oy || oy < 300) circle(g, 1050, 200 + oy * 0.3, 44, C.yellow, 5);
    for (let i = 0; i < 5; i++) cloud(g, x - 120 + mod(i * 290 + 90 - ox * 0.18, w + 200), oy ? y - 60 + mod(60 + ((i * 97) % 220) + oy, h + 120) : y + 60 + ((i * 97) % 190), 0.7 + (i % 3) * 0.25);
    if (k === 'road' || k === 'grass' || k === 'rail') {
      g.fillStyle = C.mint; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(x - 200 + mod(i * 330 - ox * 0.35, w + 500), 565 + oy, 250, 95 + (i % 2) * 45, 0, 0, 7); g.fill(); }
      const gy = 538 + oy; fill(C.green, gy, 200); line(g, [x, gy, x + w, gy], C.greenD, 5);
      if (k === 'road') { fill(C.metal, 552 + oy, 70); line(g, [x, 552 + oy, x + w, 552 + oy], C.metalD, 5); for (let i = 0; i < 9; i++) { const q = x - 90 + mod(i * 150 - ox, 1350); line(g, [q, 588 + oy, q + 70, 588 + oy], C.cream, 9); } }
      if (k === 'rail') { for (let i = 0; i < 26; i++) { const q = x - 40 + mod(i * 48 - ox, 1248); g.fillStyle = C.woodD; g.fillRect(q, 566, 24, 22); } line(g, [x, 566, x + w, 566], C.ink, 13); line(g, [x, 565, x + w, 565], C.metal, 6); }
      if (k === 'grass') for (let i = 0; i < 12; i++) { const q = x + mod(i * 97 + 20 - ox, w); line(g, [q, 585 + (i % 3) * 7 + oy, q - 6, 573 + (i % 3) * 7 + oy], C.greenD, 4); line(g, [q, 585 + (i % 3) * 7 + oy, q + 7, 571 + (i % 3) * 7 + oy], C.greenD, 4); }
    }
    if (k === 'water') { fill(C.water, 500, 120); waves(g, 500, t, C.waterL, ox); }
  }
  m.bg?.(g); g.restore(); rr(g, x, y, w, h, 36); ink(g, null, 6);
}
export function waves(g: G, y: number, t: number, c: string, ox = 0) { g.beginPath(); for (let i = 0; i <= 56; i++) g.lineTo(40 + i * 20, y + Math.sin((i * 20 + ox) * 0.045 + t * 2) * 7); ink(g, null, 9, c); }
