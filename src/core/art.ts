import type { G } from './types';

/** Farbwelt "Blechspielzeug": satte Lackfarben, dunkler Petrol-Umriss, cremefarbenes Papier. */
export const C = {
  ink: '#1d3a45', cream: '#fff4dc', paper: '#f7e6c1', white: '#ffffff',
  red: '#e2543a', redD: '#b23a26', yellow: '#f5b82e', yellowD: '#d18f12',
  green: '#5cb377', greenD: '#3a8a56', mint: '#8fd6bf', blue: '#3f9bd1', blueD: '#26729f',
  sky: '#bfe4f2', purple: '#8d6cc2', purpleD: '#684a9b', orange: '#f08a35', pink: '#ee8fa8',
  wood: '#d19a62', woodD: '#a8713d', metal: '#b9c7cf', metalD: '#8399a5', dark: '#40616e',
  water: '#46b4e8', waterL: '#a6e0fa', glow: '#fff3a8',
} as const;

export const LINE = 5;

export function rr(g: G, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  g.beginPath(); g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
/** Füllt + umrandet den aktuellen Pfad. */
export function ink(g: G, fill?: string | CanvasGradient | null, lw = LINE, stroke: string = C.ink) {
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (lw) { g.lineWidth = lw; g.strokeStyle = stroke; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
}
export function box(g: G, x: number, y: number, w: number, h: number, r: number, fill: string, lw = LINE) { rr(g, x, y, w, h, r); ink(g, fill, lw); }
export function circle(g: G, x: number, y: number, r: number, fill?: string | CanvasGradient | null, lw = LINE, stroke: string = C.ink) {
  g.beginPath(); g.arc(x, y, Math.max(0, r), 0, Math.PI * 2); ink(g, fill, lw, stroke);
}
export function poly(g: G, pts: number[], fill?: string | null, lw = LINE, close = true) {
  g.beginPath(); g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  if (close) g.closePath(); ink(g, fill, lw);
}
export function line(g: G, pts: number[], color: string, lw: number) {
  g.beginPath(); g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.lineWidth = lw; g.strokeStyle = color; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
}
/** Zeichnet lokal um (x,y), optional gedreht/skaliert. */
export function at(g: G, x: number, y: number, fn: () => void, rot = 0, sx = 1, sy = sx) {
  g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (sx !== 1 || sy !== 1) g.scale(sx, sy); fn(); g.restore();
}
/** Weicher Lichtschein (für Lampen, leuchtende Ziele). */
export function glow(g: G, x: number, y: number, r: number, color = '255,236,130', a = 0.8) {
  const gr = g.createRadialGradient(x, y, r * 0.1, x, y, r);
  gr.addColorStop(0, `rgba(${color},${a})`); gr.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}
export function gear(g: G, x: number, y: number, r: number, teeth: number, rot: number, fill: string, lw = LINE, depth = r * 0.2) {
  g.beginPath();
  const st = (Math.PI * 2) / teeth, ri = r - depth;
  for (let i = 0; i < teeth; i++) {
    const a = rot + i * st;
    g.lineTo(x + Math.cos(a - st * 0.3) * ri, y + Math.sin(a - st * 0.3) * ri);
    g.lineTo(x + Math.cos(a - st * 0.17) * r, y + Math.sin(a - st * 0.17) * r);
    g.lineTo(x + Math.cos(a + st * 0.17) * r, y + Math.sin(a + st * 0.17) * r);
    g.lineTo(x + Math.cos(a + st * 0.3) * ri, y + Math.sin(a + st * 0.3) * ri);
  }
  g.closePath(); ink(g, fill, lw);
  circle(g, x, y, ri * 0.62, 'rgba(255,255,255,.22)', 0);
  circle(g, x, y, Math.max(5, r * 0.17), C.cream, lw * 0.8);
}
export function star(g: G, x: number, y: number, r: number, fill: string = C.yellow, lw = LINE, rot = 0) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot - Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.5 : r;
    g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath(); ink(g, fill, lw);
}
export function screw(g: G, x: number, y: number, r = 6, a = 0.6) {
  circle(g, x, y, r, C.metal, 2.5); line(g, [x - Math.cos(a) * r * 0.6, y - Math.sin(a) * r * 0.6, x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6], C.ink, 2);
}
export function bulb(g: G, x: number, y: number, s: number, on: boolean) {
  if (on) glow(g, x, y, s * 2.4);
  box(g, x - s * 0.36, y + s * 0.62, s * 0.72, s * 0.5, 5, C.metal, LINE * 0.8);
  g.beginPath(); g.arc(x, y, s * 0.78, Math.PI * 0.72, Math.PI * 2.28); g.lineTo(x + s * 0.34, y + s * 0.7); g.lineTo(x - s * 0.34, y + s * 0.7); g.closePath();
  ink(g, on ? '#ffe45c' : '#e9f0f0');
  line(g, [x - s * 0.22, y + s * 0.6, x - s * 0.25, y + s * 0.05, x, y + s * 0.25, x + s * 0.25, y + s * 0.05, x + s * 0.22, y + s * 0.6], on ? C.orange : C.metalD, 3);
}

/** Tüftel, der Maskottchen-Roboter. (x,y) = Fußmitte, s = Höhe. mood: 0 neutral, 1 jubelt, 2 staunt/denkt */
export function robot(g: G, x: number, y: number, s: number, t = 0, mood = 0, color: string = C.red) {
  const u = s / 200;
  at(g, x, y, () => {
    const hop = mood === 1 ? Math.abs(Math.sin(t * 7)) * 22 : Math.sin(t * 2) * 2;
    g.fillStyle = 'rgba(29,58,69,.15)'; g.beginPath(); g.ellipse(0, 0, 62 - hop * 0.6, 9, 0, 0, 7); g.fill();
    g.translate(0, -hop);
    for (const d of [-1, 1]) { box(g, d * 24 - 9, -34, 18, 26, 5, C.metal); box(g, d * 26 - 19, -16, 38, 16, 8, C.dark); }
    for (const d of [-1, 1]) {
      const a = mood === 1 ? -2.5 + Math.sin(t * 14 + d) * 0.25 : mood === 2 && d > 0 ? -2.2 : 0.35 + Math.sin(t * 2) * 0.06;
      at(g, d * 42, -84, () => { line(g, [0, 0, 0, 34], C.ink, 17); line(g, [0, 0, 0, 34], C.metal, 8); circle(g, 0, 42, 13, color); }, -d * a);
    }
    box(g, -42, -100, 84, 70, 18, color);
    box(g, -24, -82, 48, 34, 8, C.cream); gear(g, 0, -65, 13, 8, t, C.yellow, 3);
    box(g, -10, -112, 20, 14, 3, C.metal);
    box(g, -50, -182, 100, 74, 24, C.cream);
    circle(g, -56, -146, 9, C.yellow); circle(g, 56, -146, 9, C.yellow);
    line(g, [0, -182, 0, -200], C.ink, 5); circle(g, 0, -204, 8, mood === 1 ? '#ffe45c' : C.yellow, 4);
    const blink = t % 4.1 < 0.13 ? 0.12 : 1;
    for (const d of [-1, 1]) {
      g.fillStyle = C.ink; g.beginPath(); g.ellipse(d * 21, -150, 9, 11 * blink, 0, 0, 7); g.fill();
      if (blink === 1) { g.fillStyle = '#fff'; g.beginPath(); g.arc(d * 21 + 3, -154, 3.4, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(238,143,168,.65)'; g.beginPath(); g.ellipse(d * 35, -131, 8, 5, 0, 0, 7); g.fill();
    }
    g.beginPath();
    if (mood === 1) { g.arc(0, -137, 14, 0, Math.PI); g.closePath(); ink(g, C.redD, 4); }
    else if (mood === 2) { circle(g, 0, -128, 6, C.redD, 4); }
    else { g.arc(0, -139, 14, 0.35, Math.PI - 0.35); ink(g, null, 5); }
  }, 0, u);
}
/** Zeigende Kinderhand; Fingerspitze liegt genau auf (x,y). */
export function hand(g: G, x: number, y: number, pressed: boolean, alpha = 1) {
  g.save(); g.globalAlpha *= alpha;
  if (pressed) { circle(g, x, y, 34, 'rgba(255,255,255,.35)', 5, '#fff'); }
  g.translate(x, y); const k = pressed ? 0.95 : 1.08; g.scale(k, k); g.rotate(-0.3);
  g.beginPath(); g.moveTo(-13, 12); g.arc(0, 12, 13, Math.PI, 0); g.lineTo(13, 58);
  g.quadraticCurveTo(26, 48, 34, 60); g.quadraticCurveTo(48, 54, 53, 68); g.quadraticCurveTo(68, 66, 68, 84);
  g.lineTo(66, 112); g.quadraticCurveTo(60, 142, 24, 142); g.quadraticCurveTo(-6, 142, -20, 112); g.lineTo(-40, 84);
  g.quadraticCurveTo(-38, 66, -13, 80); g.closePath(); ink(g, '#ffd9b0', 6);
  line(g, [34, 62, 34, 82], C.ink, 4); line(g, [53, 70, 53, 88], C.ink, 4);
  g.restore();
}
/** Zahl/Text in runder Kinderschrift (nur Ziffern im Kinderbereich verwenden!). */
export function num(g: G, s: string | number, x: number, y: number, size: number, fill: string = C.ink) {
  g.font = `800 ${size}px ui-rounded, "SF Pro Rounded", Nunito, "Arial Rounded MT Bold", system-ui, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fill; g.fillText(String(s), x, y + size * 0.04);
}
/** Dezentes Millimeterpapier als Werkbank-Hintergrund. */
export function bench(g: G, v: { x: number; y: number; w: number; h: number }, base: string, dots = 'rgba(29,58,69,.09)') {
  g.fillStyle = base; g.fillRect(v.x, v.y, v.w, v.h);
  g.fillStyle = dots;
  for (let x = Math.floor(v.x / 50) * 50; x < v.x + v.w; x += 50) for (let y = Math.floor(v.y / 50) * 50; y < v.y + v.h; y += 50) g.fillRect(x - 2, y - 2, 4, 4);
}
