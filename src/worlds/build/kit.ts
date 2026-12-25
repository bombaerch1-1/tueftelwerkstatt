import type { G } from '../../core/types';
import { C, at, box, circle, ink, line, poly, rr, screw } from '../../core/art';
import type { Sfx } from '../../core/sfx';

/**
 * Baukasten der Welt "Zusammenbauen".
 * Jedes Teil zeichnet sich in MODELL-Koordinaten (x 60–1140, y 130–600). Größe und Mitte werden daraus automatisch gemessen (`bounds`),
 * der Schattenriss entsteht aus derselben Zeichnung (`sil`). t = 0: ruhend, t > 0: Sekunden seit Fertigstellung.
 */
export type D = (g: G, t: number) => void;
/** Bewegung um den Drehpunkt: [dx, dy, Drehung, Größe]; bei t = 0 muss alles in Ruhe sein. */
export type Mv = (t: number) => number[];
export interface Part { n: string; d: D; k?: string; mv?: Mv; pv?: [number, number]; on?: number; after?: number[]; b?: Box }
export interface Box { x: number; y: number; w: number; h: number }
export type SceneKind = 'road' | 'grass' | 'water' | 'under' | 'sky' | 'space' | 'moon' | 'table' | 'night' | 'rail' | 'wall';
export type Sound = { [K in keyof Sfx]: Sfx[K] extends () => void ? K : never }[keyof Sfx];
export interface Model {
  /** Mit Artikel im Akkusativ: "den Bagger" */
  name: string; sc: SceneKind; parts: Part[];
  go?: [number, number]; mv?: Mv; /** Feste Kulisse, immer sichtbar. */ bg?: (g: G) => void; back?: D; front?: D; snd?: Sound; decoys?: D[];
}
/** Verschiebt fertige Teile gemeinsam. */
export const shift = (ps: Part[], dx: number, dy: number): Part[] => ps.map((p) => ({ ...p, d: (g, t) => { g.save(); g.translate(dx, dy); p.d(g, t); g.restore(); }, pv: p.pv && [p.pv[0] + dx, p.pv[1] + dy] }));
export const P = (n: string, d: D, o: Partial<Part> = {}): Part => ({ n, d, ...o });

/** Glas: durchsichtig, zählt aber (anders als andere rgba-Farben) zum Schattenriss. */
export const GL = 'rgba(191,228,242,.5)';
const HI = 'rgba(255,255,255,.42)', LO = 'rgba(29,58,69,.15)';
const soft = (v: unknown) => typeof v !== 'string' || (v.startsWith('rgba') && v !== GL);

/** Leinwand-Hülle, die alles in einer Farbe malt (Glanzlichter fallen weg). */
class Sil {
  g!: G; c = ''; grow = 0; min = 0; private fs = false; private ss = false; private lw = 1; globalAlpha = 1; font = ''; textAlign = ''; textBaseline = '';
  set fillStyle(v: unknown) { this.fs = soft(v); } set strokeStyle(v: unknown) { this.ss = soft(v); }
  set lineWidth(v: number) { this.lw = v; } set lineJoin(v: CanvasLineJoin) { this.g.lineJoin = v; } set lineCap(v: CanvasLineCap) { this.g.lineCap = v; }
  save() { this.g.save(); } restore() { this.g.restore(); } translate(x: number, y: number) { this.g.translate(x, y); } rotate(a: number) { this.g.rotate(a); } scale(x: number, y: number) { this.g.scale(x, y); }
  beginPath() { this.g.beginPath(); } closePath() { this.g.closePath(); } moveTo(x: number, y: number) { this.g.moveTo(x, y); } lineTo(x: number, y: number) { this.g.lineTo(x, y); }
  arc(x: number, y: number, r: number, a: number, b: number, c?: boolean) { this.g.arc(x, y, r, a, b, c); } arcTo(a: number, b: number, c: number, d: number, r: number) { this.g.arcTo(a, b, c, d, r); }
  ellipse(x: number, y: number, a: number, b: number, r: number, s: number, e: number, c?: boolean) { this.g.ellipse(x, y, a, b, r, s, e, c); }
  quadraticCurveTo(a: number, b: number, c: number, d: number) { this.g.quadraticCurveTo(a, b, c, d); } bezierCurveTo(a: number, b: number, c: number, d: number, e: number, f: number) { this.g.bezierCurveTo(a, b, c, d, e, f); }
  /** Im Rand-Durchgang (grow) genügen die Umrisse. In winzigen Vorschaubildern (min) fallen Kleinteile weg. */
  fill() { if (this.fs || this.grow) return; this.g.fillStyle = this.c; this.g.fill(); }
  stroke() { if (this.ss || this.lw < this.min) return; this.g.strokeStyle = this.c; this.g.lineWidth = this.lw + this.grow; this.g.stroke(); }
  fillRect(x: number, y: number, w: number, h: number) { if (this.fs) return; this.g.fillStyle = this.c; this.g.fillRect(x, y, w, h); }
  fillText() {} createRadialGradient() { return { addColorStop() {} }; }
}
const S = new Sil();
/** Teil als einfarbigen Schattenriss zeichnen; mit `edge` bekommt es einen hellen Rand. */
export function sil(g: G, d: D, color: string, edge?: string, min = 0) {
  S.g = g; S.min = min; g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
  if (edge) { S.c = edge; S.grow = 7; d(S as unknown as G, 0); }
  S.c = color; S.grow = 0; d(S as unknown as G, 0); g.restore();
}

/** Misst eine Zeichnung aus, statt sie zu malen. */
class Meter {
  x0 = 1e9; y0 = 1e9; x1 = -1e9; y1 = -1e9; private p = [1e9, 1e9, -1e9, -1e9]; private m = [1, 0, 0, 1, 0, 0]; private st: number[][] = [];
  private fs = false; private ss = false; lineWidth = 1; lineJoin = ''; lineCap = ''; globalAlpha = 1; font = ''; textAlign = ''; textBaseline = '';
  set fillStyle(v: unknown) { this.fs = soft(v); } set strokeStyle(v: unknown) { this.ss = soft(v); }
  save() { this.st.push(this.m.slice()); } restore() { this.m = this.st.pop() ?? this.m; }
  translate(x: number, y: number) { const m = this.m; m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; }
  rotate(a: number) { const [A, B, c, d, e, f] = this.m, k = Math.cos(a), s = Math.sin(a); this.m = [A * k + c * s, B * k + d * s, c * k - A * s, d * k - B * s, e, f]; }
  scale(x: number, y: number) { const m = this.m; m[0] *= x; m[1] *= x; m[2] *= y; m[3] *= y; }
  private a(x: number, y: number) { const m = this.m, p = this.p, X = m[0] * x + m[2] * y + m[4], Y = m[1] * x + m[3] * y + m[5]; p[0] = Math.min(p[0], X); p[1] = Math.min(p[1], Y); p[2] = Math.max(p[2], X); p[3] = Math.max(p[3], Y); }
  beginPath() { this.p = [1e9, 1e9, -1e9, -1e9]; } closePath() {} moveTo(x: number, y: number) { this.a(x, y); } lineTo(x: number, y: number) { this.a(x, y); }
  ellipse(x: number, y: number, r: number, q: number, o: number, a: number, b: number, ccw = false) { let s = b - a; if (Math.abs(s) >= 6.28) s = 6.2832; else if (ccw && s > 0) s -= 6.2832; else if (!ccw && s < 0) s += 6.2832; for (let i = 0; i <= 24; i++) { const u = a + (s * i) / 24, c = Math.cos(u) * r, d = Math.sin(u) * q; this.a(x + c * Math.cos(o) - d * Math.sin(o), y + c * Math.sin(o) + d * Math.cos(o)); } }
  arc(x: number, y: number, r: number, a: number, b: number, c = false) { this.ellipse(x, y, r, r, 0, a, b, c); }
  arcTo(a: number, b: number) { this.a(a, b); } quadraticCurveTo(a: number, b: number, c: number, d: number) { this.a((a + c) / 2, (b + d) / 2); this.a(c, d); }
  bezierCurveTo(a: number, b: number, c: number, d: number, e: number, f: number) { this.a((a + c) / 2, (b + d) / 2); this.a(e, f); }
  private put(w: number) { const p = this.p; if (p[0] > p[2]) return; this.x0 = Math.min(this.x0, p[0] - w); this.y0 = Math.min(this.y0, p[1] - w); this.x1 = Math.max(this.x1, p[2] + w); this.y1 = Math.max(this.y1, p[3] + w); }
  fill() { if (!this.fs) this.put(0); } stroke() { if (!this.ss) this.put((this.lineWidth / 2) * Math.hypot(this.m[0], this.m[1])); }
  fillRect(x: number, y: number, w: number, h: number) { this.beginPath(); this.a(x, y); this.a(x + w, y + h); this.fill(); } fillText() {} createRadialGradient() { return { addColorStop() {} }; }
}
export function measure(d: D): Box { const m = new Meter(); d(m as unknown as G, 0); return { x: (m.x0 + m.x1) / 2, y: (m.y0 + m.y1) / 2, w: m.x1 - m.x0, h: m.y1 - m.y0 }; }
export const bounds = (p: Part): Box => (p.b ??= measure(p.d));

// ---------------------------------------------------------------- Zeichenhelfer (Blechspielzeug)
/** Lackiertes Blech: Kasten mit Glanzkante oben und Schatten unten. */
export function bx(g: G, x: number, y: number, w: number, h: number, r: number, c: string, lw = 5) {
  box(g, x, y, w, h, r, c, lw); const q = Math.min(h * 0.28, 20);
  if (h > 24) { rr(g, x + 3, y + h - q - 2, w - 6, q, r * 0.8); g.fillStyle = LO; g.fill(); }
  if (w > 34 && h > 20) line(g, [x + Math.min(r, 24) + 5, y + 9, x + w - Math.min(r, 24) - 8, y + 9], HI, 5);
}
/** Vieleck mit einzeln gerundeten Ecken: [x, y, r, x, y, r, …] */
export function rp(g: G, a: number[], c: string | null, lw = 5) {
  const n = a.length / 3, X = (i: number) => a[(i % n) * 3], Y = (i: number) => a[(i % n) * 3 + 1];
  g.beginPath(); g.moveTo((X(n - 1) + X(0)) / 2, (Y(n - 1) + Y(0)) / 2);
  for (let i = 0; i < n; i++) g.arcTo(X(i), Y(i), X(i + 1), Y(i + 1), a[i * 3 + 2]);
  g.closePath(); ink(g, c, lw);
}
export const hl = (g: G, p: number[], w = 6) => line(g, p, HI, w);
export const sh = (g: G, p: number[]) => { poly(g, p, LO, 0); };
/** Dicke umrandete Stange. */
export function rod(g: G, p: number[], c: string, w: number) { line(g, p, C.ink, w + 9); line(g, p, c, w); if (w > 9) line(g, p.map((v, i) => (i % 2 ? v - w * 0.2 : v)), 'rgba(255,255,255,.35)', w * 0.22); }
export function el(g: G, x: number, y: number, a: number, b: number, c: string | null, lw = 5, r = 0) { g.beginPath(); g.ellipse(x, y, a, b, r, 0, Math.PI * 2); ink(g, c, lw); }
/** Fenster mit Spiegelung. */
export function win(g: G, a: number[], c: string = C.sky) { rp(g, a, c, 4.5); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < a.length; i += 3) { x0 = Math.min(x0, a[i]); x1 = Math.max(x1, a[i]); y0 = Math.min(y0, a[i + 1]); y1 = Math.max(y1, a[i + 1]); } const w = x1 - x0, h = y1 - y0; line(g, [x0 + w * 0.5, y0 + h * 0.25, x0 + w * 0.35, y0 + h * 0.6], 'rgba(255,255,255,.75)', 6); line(g, [x0 + w * 0.65, y0 + h * 0.25, x0 + w * 0.55, y0 + h * 0.5], 'rgba(255,255,255,.75)', 4); }
export const wr = (g: G, x: number, y: number, w: number, h: number, r = 8, c?: string) => win(g, [x, y, r, x + w, y, r, x + w, y + h, r, x, y + h, r], c);
export function port(g: G, x: number, y: number, r: number, c: string = C.sky, ring: string = C.yellow) { circle(g, x, y, r, ring); circle(g, x, y, r * 0.68, c, 4); g.beginPath(); g.arc(x, y, r * 0.45, 3.4, 4.6); g.lineWidth = r * 0.14; g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke(); }
/** Rad mit Reifen, Felge und Schrauben (a = Drehwinkel). */
export function wh(g: G, x: number, y: number, r: number, a: number, c: string = C.red) {
  circle(g, x, y, r, C.dark, 5);
  at(g, x, y, () => {
    for (let i = 0; i < 12; i++) { const q = (i * Math.PI) / 6; line(g, [Math.cos(q) * r * 0.84, Math.sin(q) * r * 0.84, Math.cos(q) * r * 0.93, Math.sin(q) * r * 0.93], C.ink, r * 0.09); }
    circle(g, 0, 0, r * 0.66, C.cream, 4.5); circle(g, 0, 0, r * 0.5, c, 4);
    for (let i = 0; i < 5; i++) { const q = i * 1.2566; circle(g, Math.cos(q) * r * 0.33, Math.sin(q) * r * 0.33, r * 0.075, C.cream, 0); }
    circle(g, 0, 0, r * 0.16, C.metal, 3.5);
  }, a);
  g.beginPath(); g.arc(x, y, r * 0.75, 3.6, 4.9); g.lineWidth = r * 0.08; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.35)'; g.stroke();
}
/** Speichenrad (Fahrrad, Lok, Bollerwagen). */
export function spoke(g: G, x: number, y: number, r: number, a: number, n: number, c: string, rim: number, w = 6) {
  at(g, x, y, () => { for (let i = 0; i < n; i++) { const q = (i * Math.PI * 2) / n; line(g, [0, 0, Math.cos(q) * r * 0.9, Math.sin(q) * r * 0.9], C.ink, w + 5); if (w > 3) line(g, [0, 0, Math.cos(q) * r * 0.9, Math.sin(q) * r * 0.9], c, w); } }, a);
  circle(g, x, y, r - rim / 2, null, rim + 9); circle(g, x, y, r - rim / 2, null, rim, c); circle(g, x, y, r * 0.17 + 3, C.yellow, 4);
}
export const bolts = (g: G, ...p: number[]) => { for (let i = 0; i < p.length; i += 2) screw(g, p[i], p[i + 1], 6, 0.6 + i); };
export const vents = (g: G, x: number, y: number, w: number, n: number, d = 13, c: string = C.ink) => { for (let i = 0; i < n; i++) line(g, [x, y + i * d, x + w, y + i * d], c, 5); };
/** Leuchte: aus = matt, an = strahlt. */
export function lamp(g: G, x: number, y: number, r: number, on: boolean, c: string = C.yellow) { if (on) { circle(g, x, y, r * 2.6, 'rgba(255,243,168,.28)', 0); circle(g, x, y, r * 1.8, 'rgba(255,243,168,.45)', 0); } circle(g, x, y, r, on ? C.glow : c, 4.5); circle(g, x - r * 0.3, y - r * 0.35, r * 0.25, 'rgba(255,255,255,.8)', 0); }
/** Blaulicht mit Sockel (y = Unterkante). */
export function beacon(g: G, x: number, y: number, s: number, t: number, c: string = C.blue) {
  const on = t > 0 && t * 5 % 2 < 1; if (t > 0) { at(g, x, y - s * 0.7, () => { for (const d of [0, Math.PI]) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, s * 4, d - 0.28, d + 0.28); g.closePath(); g.fillStyle = 'rgba(63,155,209,.35)'; g.fill(); } }, 0, Math.cos(t * 9), 1); }
  g.beginPath(); g.moveTo(x - s * 0.7, y - s * 0.3); g.lineTo(x - s * 0.7, y - s * 0.75); g.arc(x, y - s * 0.75, s * 0.7, Math.PI, 0); g.lineTo(x + s * 0.7, y - s * 0.3); g.closePath(); ink(g, on ? C.waterL : c, 4.5);
  line(g, [x - s * 0.35, y - s * 0.7, x - s * 0.2, y - s * 1.1], 'rgba(255,255,255,.8)', 5); box(g, x - s, y - s * 0.35, s * 2, s * 0.35, 5, C.metal, 4.5);
}
/** Raupenkette. */
export function track(g: G, x: number, y: number, w: number, h: number, t: number, n = 4, c: string = C.yellow) {
  box(g, x, y, w, h, h / 2, C.dark, 6); const r = h / 2;
  for (let i = 0, m = Math.round(w / 26), o = (t * 60) % 26; i <= m; i++) { const q = x + r * 0.6 + i * 26 - o; if (q > x + r * 0.5 && q < x + w - r * 0.5) { line(g, [q, y + 2, q, y + 12], C.ink, 6); line(g, [x * 2 + w - q, y + h - 2, x * 2 + w - q, y + h - 12], C.ink, 6); } }
  rr(g, x + 17, y + 17, w - 34, h - 34, r); ink(g, C.metalD, 4);
  for (let i = 0; i < n; i++) { const q = x + r + ((w - h) * i) / (n - 1), k = r * (i === 0 || i === n - 1 ? 0.62 : 0.5); circle(g, q, y + r, k, c, 4.5); at(g, q, y + r, () => { line(g, [-k * 0.55, 0, k * 0.55, 0], C.ink, 4); line(g, [0, -k * 0.55, 0, k * 0.55], C.ink, 4); }, t * 5); circle(g, q, y + r, k * 0.25, C.cream, 3); }
}
/** Freundliches Gesicht. */
export function face(g: G, x: number, y: number, s: number, t = 0) {
  const b = t % 2.3 > 2.15 ? 0.15 : 1; for (const d of [-1, 1]) { g.fillStyle = C.ink; g.beginPath(); g.ellipse(x + d * s, y, s * 0.3, s * 0.38 * b, 0, 0, 7); g.fill(); circle(g, x + d * s + s * 0.1, y - s * 0.12, s * 0.1, C.white, 0); }
  g.beginPath(); g.arc(x, y + s * 0.35, s * 0.55, 0.3, Math.PI - 0.3); ink(g, null, Math.max(3.5, s * 0.14));
}
// ---------------------------------------------------------------- Lebendige Zutaten (nur bei t > 0)
const V = (a: number) => a - Math.floor(a);
/** Dampf-/Rauchwölkchen. */
export function steam(g: G, x: number, y: number, t: number, dx = -60, up = 130, s = 1, c = '255,255,255') { if (t <= 0) return; for (let i = 0; i < 6; i++) { const a = V(t * 0.7 + i / 6); if (t * 0.7 + 0.001 < 1 - i / 6 && t < 1.4 && a > t * 0.7) continue; circle(g, x + dx * a + Math.sin(i * 2 + t) * 8 * a, y - up * a, (12 + 26 * a) * s, `rgba(${c},${(0.95 * (1 - a)).toFixed(2)})`, 0); } }
export function flame(g: G, x: number, y: number, w: number, h: number, t: number) { for (const [k, c] of [[1, C.red], [0.72, C.orange], [0.42, C.glow]] as const) { const q = h * k * (0.9 + 0.13 * Math.sin(t * 31 + k * 9)), a = (w * k) / 2; g.beginPath(); g.moveTo(x - a, y); g.quadraticCurveTo(x - a * 1.3, y + q * 0.45, x + Math.sin(t * 23) * 6, y + q); g.quadraticCurveTo(x + a * 1.3, y + q * 0.45, x + a, y); g.closePath(); ink(g, c, k === 1 ? 4 : 0); } }
export function bubbles(g: G, x: number, y: number, t: number, n = 7, up = 240, w = 40, c = 'rgba(255,255,255,.55)') { for (let i = 0; i < n; i++) { const a = V(t * 0.6 + i / n + i * 0.37); circle(g, x + Math.sin(i * 4 + t * 3) * w * (0.4 + a), y - up * a, 5 + (i % 3) * 5, c, 3, 'rgba(255,255,255,.9)'); } }
/** Wasserstrahl / Schüttgut: Tropfen auf einer Wurfbahn. */
/** Wasserstrahl (zusammenhängend, am Ende in Tropfen zerfallend) oder fliegende Krümel. */
export function jet(g: G, x: number, y: number, vx: number, vy: number, t: number, c: string = C.water, r = 9, life = 0.9, n = 16) {
  if (c === C.water) {
    const P = (a: number) => [x + vx * a, y + vy * a + 420 * a * a], end = Math.min(t, life * 0.72), p: number[] = []; if (end <= 0) return; for (let a = 0; a <= end + 0.001; a += 0.03) { const [X, Y] = P(a); p.push(X, Y + Math.sin(a * 34 - t * 26) * a * 4); }
    if (p.length > 2) { line(g, p, C.blueD, r * 1.5 + 5); line(g, p, C.water, r * 1.5); g.save(); g.translate(-1, -r * 0.35); line(g, p, 'rgba(255,255,255,.55)', r * 0.28); g.restore(); }
    for (let i = 0; i < n; i++) { const a = life * (0.62 + V(t * 1.5 + i * 0.618) * 0.5); if (a > t) continue; const [X, Y] = P(a); circle(g, X + Math.sin(i * 7) * 9 * a, Y + Math.cos(i * 5) * 16 * a, r * (0.28 + V(i * 0.37) * 0.22), C.water, 2.2, C.blueD); }
    return;
  }
  for (let i = 0; i < n; i++) { const a = V(t / life + i / n) * life; if (a > t) continue; const q = 0.65 + V(i * 0.618) * 0.7, u = 0.7 + V(i * 0.37) * 0.6, X = x + vx * a * q, Y = y + vy * a * u + 420 * a * a, k = r * (0.7 + a * 0.7) * u; circle(g, X, Y, k, c, 3); circle(g, X - k * 0.3, Y - k * 0.3, r * 0.3, 'rgba(255,255,255,.7)', 0); }
}
export function beam(g: G, p: number[], a = 0.55) { poly(g, p, `rgba(255,236,130,${a})`, 0); }
export function wave(g: G, x: number, y: number, t: number, dir = 1, n = 3, c: string = C.cream) { for (let i = 0; i < n; i++) { const a = V(t * 1.4 + i / n); g.beginPath(); g.arc(x, y, 30 + a * 90, dir > 0 ? -0.7 : Math.PI - 0.7, dir > 0 ? 0.7 : Math.PI + 0.7); g.globalAlpha = 1 - a; ink(g, null, 8, c); g.globalAlpha = 1; } }
export function note(g: G, x: number, y: number, s: number, c: string) { line(g, [x + s * 0.32, y, x + s * 0.32, y - s * 1.3], C.ink, s * 0.18); poly(g, [x + s * 0.32, y - s * 1.3, x + s, y - s * 0.95, x + s, y - s * 0.6, x + s * 0.32, y - s * 0.95], C.ink, 2); el(g, x, y, s * 0.42, s * 0.32, c, 4, -0.3); }
export function notes(g: G, x: number, y: number, t: number, dx = 120) { [C.red, C.blue, C.yellow, C.green].forEach((c, i) => { const a = V(t * 0.55 + i / 4); if (a > t * 0.55) return; g.globalAlpha = Math.min(1, 3 * (1 - a)); note(g, x + dx * a + Math.sin(t * 4 + i) * 18, y - 170 * a, 26, c); g.globalAlpha = 1; }); }
export const spark = (g: G, x: number, y: number, s: number, t: number, c: string = C.yellow) => { if (t * 6 % 2 > 1.1) return; for (let i = 0; i < 6; i++) { const a = i * 1.047 + Math.floor(t * 6); line(g, [x + Math.cos(a) * s * 0.5, y + Math.sin(a) * s * 0.5, x + Math.cos(a) * s, y + Math.sin(a) * s], c, 6); } };
/** Strom-Punkte, die einer Leitung folgen. */
export function flow(g: G, p: number[], t: number, c: string = C.glow, n = 6, r = 7) { if (t <= 0) return; const L: number[] = [0]; for (let i = 2; i < p.length; i += 2) L.push(L[L.length - 1] + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1])); const T = L[L.length - 1]; for (let k = 0; k < n; k++) { const s = V(t * 0.6 + k / n) * T; let i = 1; while (i < L.length - 1 && L[i] < s) i++; const f = (s - L[i - 1]) / (L[i] - L[i - 1] || 1), j = i * 2; circle(g, p[j - 2] + (p[j] - p[j - 2]) * f, p[j - 1] + (p[j + 1] - p[j - 1]) * f, r, c, 3); } }
export const amp = (t: number) => Math.min(1, t * 2);
export const osc = (t: number, w: number, a: number) => Math.sin(t * w) * a;
/** 0→1→0 weich (beginnt bei 0). */
export const sw = (t: number, w: number) => (1 - Math.cos(t * w)) / 2;
export const to = (t: number, s: number) => { const k = Math.min(1, t / s); return k * k * (3 - 2 * k); };
export const spin = (w: number): Mv => (t) => [0, 0, t * w];
/** Leiter zwischen zwei Punkten. */
export function ladder(g: G, x0: number, y0: number, x1: number, y1: number, w: number, c: string, n = 8) {
  const L = Math.hypot(x1 - x0, y1 - y0); at(g, x0, y0, () => { for (let i = 0; i <= n; i++) { const q = 12 + ((L - 24) * i) / n; line(g, [q, -w / 2, q, w / 2], C.ink, 11); line(g, [q, -w / 2, q, w / 2], c, 4); } for (const s of [-1, 1]) rod(g, [0, (s * w) / 2, L, (s * w) / 2], c, 8); }, Math.atan2(y1 - y0, x1 - x0));
}
