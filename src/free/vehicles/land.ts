import type { G, View } from '../../core/types';
import { C, at, box, circle, gear, glow, ink, line, poly, rr, star } from '../../core/art';
import { rng } from '../../core/util';
import { LEN, type Chunk, type Prop, type Sim } from './sim';

/** Himmel oben/unten, zwei Hügelketten, Boden, Bodenkante, Bodentupfen */
const PAL: [string, string, string, string, string, string, string][] = [
  [C.sky, C.cream, C.mint, C.green, C.wood, C.green, C.woodD],
  [C.paper, C.cream, C.yellow, C.orange, C.yellow, C.cream, C.yellowD],
  [C.blue, C.sky, C.sky, C.white, C.sky, C.white, C.waterL],
  [C.ink, C.purpleD, C.dark, C.metalD, C.metalD, C.metal, C.dark],
  [C.blueD, C.water, C.blue, C.blueD, C.yellow, C.paper, C.yellowD],
  [C.sky, C.cream, C.metal, C.metalD, C.dark, C.metal, C.ink],
];
const S = Math.sin;
const ridge = (g: G, v: View, off: number, base: number, amp: number, f: number, col: string) => {
  g.beginPath(); g.moveTo(v.x, v.y + v.h); for (let x = v.x; x <= v.x + v.w + 40; x += 40) { const q = (x + off) * f; g.lineTo(x, base - (S(q) + S(q * 2.3 + 1) * 0.45 + S(q * 0.37 + 2) * 0.8) * amp); } g.lineTo(v.x + v.w + 40, v.y + v.h); g.closePath(); g.fillStyle = col; g.fill();
};
const rh = (X: number, amp: number, f: number) => { const q = X * f; return (S(q) + S(q * 2.3 + 1) * 0.45 + S(q * 0.37 + 2) * 0.8) * amp; };
const cloud = (g: G, x: number, y: number, k: number, c = 'rgba(255,255,255,.85)') => { g.fillStyle = c; g.beginPath(); g.arc(x, y, 26 * k, 0, 7); g.arc(x + 32 * k, y - 14 * k, 34 * k, 0, 7); g.arc(x + 70 * k, y, 27 * k, 0, 7); g.rect(x, y, 70 * k, 27 * k); g.fill(); };
const loop = (v: View, x: number, w: number) => { const m = v.w + w * 2; return v.x - w + ((((x - v.x) % m) + m) % m); };

export function backdrop(g: G, v: View, th: number, cx: number, cy: number, t: number) {
  const p = PAL[th], gr = g.createLinearGradient(0, v.y, 0, 620); gr.addColorStop(0, p[0]); gr.addColorStop(1, p[1]); g.fillStyle = gr; g.fillRect(v.x, v.y, v.w, v.h);
  const o = cx * 90, sy = -cy * 12;
  if (th === 3) {
    for (let i = 0; i < 46; i++) { const x = loop(v, i * 397.3 - o * 0.01, 10), y = v.y + ((i * 173.7) % 460), r = 2 + (i % 3) + S(t * 2 + i) * 0.8; g.fillStyle = i % 5 ? C.cream : C.yellow; g.fillRect(x, y, r, r); }
    circle(g, 900, 210, 62, C.blue, 5); g.save(); g.beginPath(); g.arc(900, 210, 59, 0, 7); g.clip(); circle(g, 878, 190, 28, C.green, 0); circle(g, 925, 232, 22, C.green, 0); circle(g, 915, 170, 12, C.white, 0); g.restore();
  } else if (th === 4) {
    for (let i = 0; i < 5; i++) { const x = 100 + i * 270 + S(t * 0.4 + i) * 30; g.beginPath(); g.moveTo(x, v.y); g.lineTo(x + 90, v.y); g.lineTo(x - 60, 640); g.lineTo(x - 220, 640); g.closePath(); g.fillStyle = 'rgba(255,255,255,.09)'; g.fill(); }
    for (let i = 0; i < 18; i++) { const x = loop(v, i * 211 - o * 0.3, 20) + S(t * 2 + i) * 8, y = 700 - ((t * 40 * (1 + (i % 3) * 0.3) + i * 97) % 760); circle(g, x, y, 4 + (i % 4) * 2.5, 'rgba(255,255,255,.25)', 2, 'rgba(255,255,255,.5)'); }
  } else {
    const sx = 950, col = th === 1 ? C.orange : C.yellow; glow(g, sx, 210, 150, '255,240,170', 0.75); at(g, sx, 210, () => { for (let i = 0; i < 10; i++) { const a = i * 0.628; line(g, [Math.cos(a) * 66, S(a) * 66, Math.cos(a) * 80, S(a) * 80], col, 8); } }, t * 0.15); circle(g, sx, 210, 50, col, 5);
    if (th !== 1) for (let i = 0; i < 5; i++) cloud(g, loop(v, i * 341 - o * 0.06 - t * 8, 140), 175 + ((i * 83) % 150), 0.75 + (i % 3) * 0.25);
  }
  ridge(g, v, o * 0.12, 500 + sy, th === 3 ? 26 : 44, 0.0042, p[2]);
  if (th === 1) for (let i = 0; i < 3; i++) { const x = loop(v, i * 610 + 250 - o * 0.2, 220), k = 1 + (i % 2) * 0.35, y = 560 + sy; poly(g, [x - 150 * k, y, x, y - 190 * k, x + 150 * k, y], C.yellow, 4); poly(g, [x, y - 190 * k, x + 150 * k, y, x + 40 * k, y], C.yellowD, 4); }
  if (th === 5) for (let i = 0; i < 11; i++) { const w = 120 + (i % 3) * 26, x = loop(v, i * 157 - o * 0.2, 160), h = 180 + ((i * 67) % 170), y = 580 + sy, c = [C.orange, C.mint, C.pink, C.yellow, C.purple][i % 5]; box(g, x, y - h, w, h + 200, 4, c, 4); if (i % 2) poly(g, [x - 6, y - h, x + w / 2, y - h - 46, x + w + 6, y - h], C.redD, 4); for (let a = 0; a < 3; a++) for (let b = 0; b < Math.floor(h / 58); b++) box(g, x + 16 + a * ((w - 30) / 3), y - h + 20 + b * 56, 22, 30, 3, (i + a + b) % 3 ? C.sky : C.glow, 3); }
  const haze = ['', 'rgba(255,244,220,.35)', '', '', '', 'rgba(191,228,242,.5)'][th]; if (haze) { const hz = g.createLinearGradient(0, 260, 0, 440); hz.addColorStop(0, haze.replace(/[^,]+\)$/, '0)')); hz.addColorStop(1, haze); g.fillStyle = hz; g.fillRect(v.x, 260, v.w, v.y + v.h - 260); }
  const rb = 545 + sy * 1.6; ridge(g, v, o * 0.3 + 700, rb, 26, 0.0058, p[3]);
  if (th < 3) for (let i = 0; i < 7; i++) { const x = loop(v, i * 233 - o * 0.3, 90), k = 0.5 + (i % 3) * 0.1; decor(g, th, i % 3 === 2 ? 1 : 0, x, rb - rh(x + o * 0.3 + 700, 26, 0.0058) + 4, k, t, i); }
  if (th < 3) { g.save(); g.globalAlpha = 0.28; g.fillStyle = p[1]; g.fillRect(v.x, 330, v.w, v.y + v.h - 330); g.restore(); }
  if (th === 4) {
    for (let i = 0; i < 6; i++) fish(g, loop(v, i * 331 - o * 0.35 - t * 30 * (i % 2 ? 1 : 0.6), 60), 190 + ((i * 131) % 270) + S(t * 1.4 + i) * 12, 0.7 + (i % 3) * 0.25, [C.orange, C.yellow, C.pink, C.red][i % 4], t + i);
  }
}
function fish(g: G, x: number, y: number, k: number, c: string, t: number) { at(g, x, y, () => { const w = S(t * 8) * 8; poly(g, [22, 0, 44, -16 + w, 44, 16 + w], c, 3.5); g.beginPath(); g.ellipse(0, 0, 28, 18, 0, 0, 7); ink(g, c, 3.5); line(g, [4, -13, 4, 13], C.cream, 5); circle(g, -14, -4, 4.5, C.ink, 0); circle(g, -15, -5.5, 1.6, '#fff', 0); }, 0, k); }

/** k 0,1 = groß (Baum …), 2.. = klein */
function decor(g: G, th: number, k: number, x: number, y: number, s: number, t: number, n: number) {
  const w = S(t * 1.6 + n) * 0.03;
  at(g, x, y, () => {
    switch (th * 10 + k) {
      case 0: line(g, [0, 6, 0, -70], C.ink, 22); line(g, [0, 6, 0, -70], C.woodD, 13); at(g, 0, -60, () => { for (const [a, b, r] of [[-34, -26, 36], [34, -26, 36], [0, -62, 44]]) circle(g, a, b, r, C.green, 5); circle(g, 0, -34, 34, C.green, 0); circle(g, -14, -76, 9, W, 0); if (n % 2) for (const [a, b] of [[-30, -24], [16, -62], [28, -20], [-4, -30]]) circle(g, a, b, 8, C.red, 3); }, w); break;
      case 1: at(g, 0, 0, () => { box(g, -8, -26, 16, 32, 3, C.woodD, 4); for (const [a, b] of [[-30, 58], [-62, 48], [-94, 36]]) poly(g, [-b, a + 8, 0, a - 50, b, a + 8], C.greenD, 4.5); }, w); break;
      case 2: case 3: { const c = [C.red, C.yellow, C.pink, C.white][n % 4]; line(g, [0, 4, 0, -32], C.greenD, 5); at(g, 0, -36, () => { for (let i = 0; i < 5; i++) circle(g, Math.cos(i * 1.257) * 10, S(i * 1.257) * 10, 7.5, c, 3); circle(g, 0, 0, 6, C.orange, 2.5); }, w * 4); break; }
      case 4: { const j = Math.max(0, S(t * 2 + n)) * 3; for (const a of [-16, 14]) line(g, [a, 2, a, -14], C.ink, 7); for (const [a, b, r] of [[-20, -28, 17], [0, -36, 20], [20, -28, 17]]) circle(g, a, b - j, r, C.white, 4); circle(g, 0, -26 - j, 18, C.white, 0); at(g, 34, -40 - j, () => { g.beginPath(); g.ellipse(0, 0, 12, 14, 0.3, 0, 7); ink(g, C.dark, 3.5); circle(g, 4, -4, 3, '#fff', 0); }); break; }
      case 10: case 11: { const c = C.green; line(g, [0, 4, 0, -84], C.ink, 34); line(g, [-2, -34, -34, -38, -34, -62], C.ink, 26); line(g, [2, -46, 32, -50, 32, -78], C.ink, 26); line(g, [0, 4, 0, -84], c, 24); line(g, [-2, -34, -34, -38, -34, -62], c, 16); line(g, [2, -46, 32, -50, 32, -78], c, 16); for (let i = 0; i < 4; i++) line(g, [-3, -14 - i * 20, 3, -18 - i * 20], C.greenD, 4); if (k) circle(g, 0, -104, 9, C.pink, 4); break; }
      case 12: case 13: poly(g, [-36, 6, -28, -22, -4, -34, 22, -24, 36, 6], C.wood, 4.5); line(g, [-14, -18, 0, -23], W, 5); break;
      case 14: { const b = S(t + n) * 3; for (const a of [-20, -8, 14, 24]) line(g, [a, 2, a, -26], C.ink, 9); g.beginPath(); g.moveTo(-32, -28); g.quadraticCurveTo(-24, -62, -10, -44); g.quadraticCurveTo(4, -66, 16, -44); g.quadraticCurveTo(32, -40, 28, -26); g.closePath(); ink(g, C.wood, 4); line(g, [26, -34, 44, -44, 46, -66 + b], C.ink, 14); line(g, [26, -34, 44, -44, 46, -66 + b], C.wood, 7); g.beginPath(); g.ellipse(53, -68 + b, 13, 9, 0.1, 0, 7); ink(g, C.wood, 4); circle(g, 52, -71 + b, 2.6, C.ink, 0); break; }
      case 20: case 21: box(g, -8, -22, 16, 28, 3, C.woodD, 4); for (const [a, b] of [[-24, 58], [-58, 46], [-90, 34]]) { poly(g, [-b, a + 8, 0, a - 52, b, a + 8], C.greenD, 4.5); poly(g, [-b * 0.42, a - 23, 0, a - 52, b * 0.42, a - 23, 0, a - 15], C.white, 0); } break;
      case 22: circle(g, 0, -20, 24, C.white, 4.5); circle(g, 0, -56, 18, C.white, 4.5); circle(g, 5, -60, 2.8, C.ink, 0); circle(g, -5, -60, 2.8, C.ink, 0); poly(g, [0, -56, 20, -52, 0, -50], C.orange, 3); box(g, -13, -90, 26, 20, 3, C.dark, 4); line(g, [-19, -72, 19, -72], C.ink, 6); line(g, [-15, -42, 15, -42], C.red, 8); break;
      case 23: g.beginPath(); g.arc(0, 4, 44, Math.PI, 0); g.closePath(); ink(g, C.white, 4.5); for (const a of [-14, -28]) line(g, [-36, a, 36, a], C.sky, 3); g.beginPath(); g.arc(14, 4, 17, Math.PI, 0); g.closePath(); ink(g, C.dark, 4); break;
      case 24: { const q = S(t * 5 + n) * 0.1; at(g, 0, 0, () => { g.beginPath(); g.ellipse(0, -28, 18, 27, 0, 0, 7); ink(g, C.dark, 4); g.beginPath(); g.ellipse(4, -24, 11, 20, 0, 0, 7); g.fillStyle = C.white; g.fill(); circle(g, 6, -44, 3, '#fff', 0); circle(g, 7, -44, 1.6, C.ink, 0); poly(g, [10, -42, 24, -38, 10, -35], C.orange, 3); line(g, [-6, 0, 4, 0], C.orange, 6); }, q); break; }
      case 30: case 33: poly(g, [-26, 6, -34, -30, -20, -52, -8, -26, 4, -78, 18, -30, 30, -42, 32, 6], [C.purple, C.mint, C.pink][n % 3], 4.5); line(g, [4, -66, 6, -20], W, 4); break;
      case 31: { const b = S(t * 2 + n) * 6; circle(g, 0, -40 + b, 22, C.green, 4.5); line(g, [-10, -60 + b, -18, -78 + b], C.ink, 4); line(g, [10, -60 + b, 18, -78 + b], C.ink, 4); circle(g, -18, -80 + b, 5, C.yellow, 3); circle(g, 18, -80 + b, 5, C.yellow, 3); circle(g, 0, -44 + b, 10, '#fff', 3); circle(g, 3, -44 + b, 4.5, C.ink, 0); g.beginPath(); g.arc(0, -32 + b, 7, 0.3, 2.8); ink(g, null, 3); g.beginPath(); g.moveTo(-34, 4); g.quadraticCurveTo(0, -36, 34, 4); g.closePath(); ink(g, C.metal, 4); break; }
      case 32: g.beginPath(); g.ellipse(0, 4, 44, 9, 0, 0, 7); ink(g, C.dark, 4); break;
      case 34: line(g, [0, 4, 0, -80], C.ink, 8); line(g, [0, 4, 0, -80], C.metal, 3); box(g, 2, -80, 50, 32, 3, C.red, 4); star(g, 27, -64, 9, C.yellow, 2.5); break;
      case 40: case 41: for (const d of [-18, 0, 18]) { const p: number[] = []; for (let i = 0; i <= 6; i++) p.push(d + S(t * 1.8 + i * 0.7 + d) * i * 2.4, 6 - i * (15 + Math.abs(d) * -0.2)); line(g, p, C.ink, 15); line(g, p, d ? C.green : C.greenD, 8); } break;
      case 42: for (const [a, b, c] of [[-0.6, 44, 0], [0, 58, 0], [0.6, 44, 0], [-0.25, 40, 1], [0.3, 38, 1]]) { const X = S(a) * b, Y = -Math.cos(a) * b; line(g, [0, 4, X, Y], C.ink, 17 - c * 4); line(g, [0, 4, X, Y], C.pink, 9 - c * 3); } break;
      case 43: g.beginPath(); g.moveTo(-24, 4); g.quadraticCurveTo(-30, -34, 0, -36); g.quadraticCurveTo(30, -34, 24, 4); g.closePath(); ink(g, C.orange, 4); for (const a of [-12, 0, 12]) line(g, [a * 0.4, 0, a, -26], C.cream, 4); break;
      case 44: star(g, 0, -20, 26, C.red, 4.5, S(t + n) * 0.15); circle(g, -5, -22, 3, C.ink, 0); circle(g, 6, -22, 3, C.ink, 0); break;
      case 50: case 53: line(g, [0, 4, 0, -122], C.ink, 13); line(g, [0, 4, 0, -122], C.dark, 6); line(g, [0, -122, 30, -128], C.ink, 11); glow(g, 34, -112, 34, '255,236,130', 0.7); poly(g, [18, -128, 50, -128, 44, -112, 24, -112], C.yellow, 4); break;
      case 51: line(g, [0, 4, 0, -60], C.ink, 17); line(g, [0, 4, 0, -60], C.woodD, 9); circle(g, 0, -84, 36, C.green, 5); circle(g, -10, -96, 8, W, 0); box(g, -20, -8, 40, 14, 3, C.metal, 4); break;
      case 52: box(g, -13, -44, 26, 48, 7, C.red, 4); circle(g, 0, -26, 8, C.yellow, 3.5); line(g, [-19, -26, -13, -26], C.ink, 9); line(g, [13, -26, 19, -26], C.ink, 9); g.beginPath(); g.arc(0, -44, 13, Math.PI, 0); g.closePath(); ink(g, C.red, 4); break;
      case 54: { line(g, [0, 4, 0, -76], C.ink, 11); box(g, -15, -136, 30, 72, 8, C.dark, 4); const q = Math.floor(t / 1.6 + n) % 3; [C.red, C.yellow, C.green].forEach((c, i) => circle(g, 0, -122 + i * 22, 8, i === q ? c : C.ink, 3)); break; }
    }
  }, 0, s);
}
const W = 'rgba(255,255,255,.4)';

interface Dec { x: number; k: number; s: number; n: number }
const cache = new Map<string, Dec[]>();
const decs = (sim: Sim, c: Chunk) => {
  const key = `${sim.theme}/${c.i}`; let d = cache.get(key); if (d) return d; if (cache.size > 200) cache.clear();
  const r = rng('deko' + key); d = [];
  for (let u = 1 + r.next() * 2; u < LEN - 1; u += 1.7 + r.next() * 2.4) { const x = c.i * LEN + u; if (sim.water(x) !== null || (c.f === 'bounce' && Math.abs(u - 11) < 2)) continue; d.push({ x, k: r.next() < 0.4 ? r.int(0, 1) : r.int(2, 4), s: 0.85 + r.next() * 0.35, n: r.int(0, 20) }); }
  cache.set(key, d); return d;
};
/** Alles hinter dem Fahrzeug. Koordinaten: Meter × 90. x0..x1 in Metern, yb = unterer Bildrand. */
export function scenery(g: G, sim: Sim, x0: number, x1: number, t: number) {
  for (let i = Math.floor(x0 / LEN); i <= Math.floor(x1 / LEN); i++) {
    const c = sim.chunk(i), X = i * LEN;
    for (const d of decs(sim, c)) if (d.x > x0 - 1.5 && d.x < x1 + 1.5) decor(g, sim.theme, d.k, d.x * 90, sim.ground(d.x) * 90 + 2, d.s, t, d.n);
    if (c.f === 'seesaw') { poly(g, [(X + 12.3) * 90, 4, (X + 13) * 90, -92, (X + 13.7) * 90, 4], C.red, 5); }
    if (c.f === 'bridge') for (const x of [X + 5, X + 21]) { line(g, [x * 90, 10, x * 90, -130], C.ink, 20); line(g, [x * 90, 10, x * 90, -130], C.wood, 11); circle(g, x * 90, -134, 12, C.red, 4); }
    if (c.f === 'ramp') { const x = (X + 12.4) * 90, y = sim.ground(X + 12.4) * 90; line(g, [x, y, x, y - 120], C.ink, 8); poly(g, [x, y - 120, x + 58, y - 100, x, y - 78], C.red, 4); star(g, x + 19, y - 100, 9, C.yellow, 2.5); }
    for (const s of c.items) if (!s.got && s.x > x0 - 1 && s.x < x1 + 1) { const y = s.y * 90 + S(t * 3 + s.x) * 6; if (s.k === 'star') star(g, s.x * 90, y, 27, C.yellow, 5, S(t * 2 + s.x) * 0.2); else gear(g, s.x * 90, y, 27, 8, t * 1.5, C.mint, 5); circle(g, s.x * 90 - 8, y - 9, 4, 'rgba(255,255,255,.8)', 0); }
  }
}
export function terrain(g: G, sim: Sim, x0: number, x1: number, yb: number, t: number) {
  const p = PAL[sim.theme], a = Math.floor(x0 * 4) / 4, top: number[] = []; for (let x = a; x <= x1 + 0.3; x += 0.25) top.push(x * 90, sim.ground(x) * 90);
  // Wasserflächen
  g.fillStyle = sim.theme === 3 ? 'rgba(141,108,194,.75)' : 'rgba(70,180,232,.8)'; let run: number[] = [];
  const flush = () => { if (run.length > 2) { g.beginPath(); g.moveTo(run[0], run[1]); for (let i = 2; i < run.length; i += 2) g.lineTo(run[i], run[i + 1]); for (let i = run.length - 2; i >= 0; i -= 2) g.lineTo(run[i], sim.ground(run[i] / 90) * 90 + 6); g.closePath(); g.fill(); g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.moveTo(run[0], run[1]); for (let i = 2; i < run.length; i += 2) g.lineTo(run[i], run[i + 1]); g.stroke(); } run = []; };
  for (let x = a; x <= x1 + 0.3; x += 0.25) { const w = sim.water(x); if (w === null || w > sim.ground(x) + 0.05) flush(); else run.push(x * 90, w * 90 + S(x * 3 + t * 3) * 3); } flush();
  const path = () => { g.beginPath(); g.moveTo(top[0], top[1]); for (let i = 2; i < top.length; i += 2) g.lineTo(top[i], top[i + 1]); };
  path(); g.lineTo(top[top.length - 2], yb); g.lineTo(top[0], yb); g.closePath(); g.fillStyle = p[4]; g.fill();
  // Tupfen im Erdreich
  for (let x = Math.floor(x0); x <= x1; x++) for (let k = 0; k < 4; k++) { const q = Math.abs(S(x * 12.98 + k * 78.2) * 437.5) % 1, y = (sim.ground(x + q) + 0.8 + k * 0.95 + q * 0.4) * 90; if (y > yb) continue; g.fillStyle = p[6]; g.beginPath(); g.ellipse((x + q) * 90, y, 9 + q * 13, 6 + q * 6, 0, 0, 7); g.fill(); }
  g.save(); g.translate(0, 15); path(); g.lineWidth = 32; g.lineJoin = 'round'; g.lineCap = 'butt'; g.strokeStyle = p[5]; g.stroke(); g.restore(); path(); g.lineWidth = 6; g.strokeStyle = C.ink; g.stroke();
  if (sim.theme === 5) { g.save(); g.translate(0, 56); g.setLineDash([60, 50]); g.lineDashOffset = top[0]; path(); g.lineWidth = 8; g.strokeStyle = C.cream; g.stroke(); g.setLineDash([]); g.restore(); }
  if (sim.theme === 0) { g.strokeStyle = C.greenD; g.lineWidth = 5; g.beginPath(); for (let x = Math.floor(x0 * 2) / 2; x <= x1; x += 0.5) { const y = sim.ground(x) * 90; g.moveTo(x * 90 - 7, y + 22); g.lineTo(x * 90, y + 12); g.lineTo(x * 90 + 7, y + 22); } g.stroke(); }
  for (let i = Math.floor(x0 / LEN); i <= Math.floor(x1 / LEN); i++) if (sim.chunk(i).f === 'bounce') { const x = (i * LEN + 11) * 90, q = Math.abs(S(t * 3)) * 5; box(g, x - 120, -8, 240, 20, 8, C.dark, 5); for (const d of [-84, 0, 84]) line(g, [x + d - 14, -8, x + d + 14, -14, x + d - 14, -20], C.metal, 5); g.beginPath(); g.moveTo(x - 124, -20); g.quadraticCurveTo(x, -34 - q, x + 124, -20); g.closePath(); ink(g, C.red, 5); poly(g, [x - 24, -58 - q, x, -86 - q, x + 24, -58 - q], C.yellow, 4.5); }
}
export function prop(g: G, p: Prop, th: number) {
  if (p.dead) return; const q = p.b.getPosition(), w = p.w * 90, h = p.h * 90;
  at(g, q.x * 90, q.y * 90, () => {
    if (p.k === 'plank') { box(g, -w / 2 - 1, -h / 2, w + 2, h + 5, 4, p.c ? C.wood : C.woodD, 4); return; }
    if (p.k === 'saw') { box(g, -w / 2, -h / 2 - 1, w, h + 6, 7, C.yellow, 5); for (let x = -w / 2 + 40; x < w / 2 - 20; x += 80) line(g, [x, -h / 2 + 4, x + 24, h / 2], C.redD, 6); circle(g, 0, 2, 13, C.metal, 4); return; }
    if (p.k === 'ball') { const c = th === 2 ? C.white : [C.red, C.blue, C.yellow, C.green, C.purple, C.orange][p.c]; circle(g, 0, 0, w / 2, c, 5); if (th === 3 || th === 1) { circle(g, -w * 0.12, w * 0.1, w * 0.1, 'rgba(29,58,69,.25)', 0); circle(g, w * 0.17, -w * 0.13, w * 0.07, 'rgba(29,58,69,.25)', 0); } else { g.beginPath(); g.ellipse(0, 0, w * 0.18, w / 2 - 4, 0, 0, 7); ink(g, null, 4); } circle(g, -w * 0.2, -w * 0.22, w * 0.07, 'rgba(255,255,255,.7)', 0); return; }
    if (p.k === 'pin') {
      if (th === 5 || th === 0) { poly(g, [-14, h / 2 - 7, -5, -h / 2, 5, -h / 2, 14, h / 2 - 7], C.orange, 4); line(g, [-8, 2, 8, 2], C.white, 9); box(g, -19, h / 2 - 9, 38, 9, 3, C.orange, 4); }
      else if (th === 2) { poly(g, [-15, h / 2, -11, -h / 2 + 14, 0, -h / 2, 11, -h / 2 + 14, 15, h / 2], C.waterL, 4); line(g, [-4, -16, -5, 18], C.white, 5); }
      else { g.beginPath(); g.moveTo(-13, h / 2); g.quadraticCurveTo(-20, 6, -7, -14); g.lineTo(7, -14); g.quadraticCurveTo(20, 6, 13, h / 2); g.closePath(); ink(g, C.cream, 4); circle(g, 0, -26, 12, C.cream, 4); line(g, [-7, -13, 7, -13], C.red, 6); } return;
    }
    const c = th === 2 ? C.waterL : th === 3 ? C.metal : th === 4 ? C.orange : [C.wood, C.wood, C.yellow, C.wood, C.mint, C.pink][p.c]; box(g, -w / 2, -h / 2, w, h, 6, c, 5);
    if (th === 2) { line(g, [-18, 8, 8, -18], C.white, 6); return; } if (th === 4) { line(g, [-w / 2, -6, w / 2, -6], C.ink, 5); box(g, -8, -13, 16, 16, 3, C.yellow, 4); return; }
    if (c === C.wood || th === 3) { rr(g, -w / 2 + 11, -h / 2 + 11, w - 22, h - 22, 3); ink(g, null, 4, th === 3 ? C.metalD : C.woodD); line(g, [-w / 2 + 14, h / 2 - 14, w / 2 - 14, -h / 2 + 14], th === 3 ? C.metalD : C.woodD, 6); }
    else { line(g, [0, -h / 2, 0, h / 2], C.red, 10); line(g, [-w / 2, 0, w / 2, 0], C.red, 10); circle(g, 0, 0, 8, C.red, 4); }
  }, p.b.getAngle());
}
/** Kleines rundes Bild je Landschaft */
export function themeIcon(g: G, th: number, x: number, y: number, r: number, t: number) {
  const p = PAL[th]; circle(g, x, y, r, p[0], 5); g.save(); g.beginPath(); g.arc(x, y, r - 2, 0, 7); g.clip();
  g.fillStyle = th === 5 ? C.dark : p[5]; g.beginPath(); g.ellipse(x, y + r * 0.95, r * 1.3, r * 0.62, 0, 0, 7); g.fill();
  if (th === 4) { fish(g, x - 2 + S(t) * 3, y - 5, 0.62, C.orange, t); } else if (th === 3) { circle(g, x + 14, y - 14, 7, C.blue, 2.5); poly(g, [x - 16, y + 18, x - 16, y - 8, x - 7, y - 24, x + 2, y - 8, x + 2, y + 18], C.cream, 3.5); circle(g, x - 7, y - 3, 4, C.red, 2.5); }
  else if (th === 5) { box(g, x - 22, y - 16, 20, 32, 2, C.orange, 3.5); box(g, x + 1, y - 26, 19, 42, 2, C.yellow, 3.5); for (const [a, b] of [[-15, -8], [7, -18], [7, -4]]) { g.fillStyle = C.sky; g.fillRect(x + a, y + b, 7, 8); } }
  else { if (th < 2) circle(g, x + 17, y - 17, 8, C.yellow, 2.5); decor(g, th, th === 1 ? 0 : th === 2 ? 22 % 10 : 0, x - (th === 2 ? 0 : 5), y + 20, th === 2 ? 0.48 : 0.38, t, 1); }
  g.restore(); circle(g, x, y, r, null, 5);
}
