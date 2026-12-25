import type { G, Pt } from '../../core/types';
import { C, at, box, circle, glow, ink, line, poly } from '../../core/art';
import { bits, DX, DY, type Liquid, type TargetKind } from './gen';

export const LIQ = [{ c: C.water, l: C.waterL, d: C.blueD }, { c: C.orange, l: '#ffc07a', d: C.redD }] as const;

/** Punkte vom Rand (Anschluss d) bis zur Mitte; Bögen als echte Kurve. */
function half(mask: number, d: number, s: number): Pt[] {
  const E = (k: number) => ({ x: (DX[k] * s) / 2, y: (DY[k] * s) / 2 });
  const ds = bits(mask), a = E(d), out: Pt[] = [];
  if (ds.length === 2 && ds[1] - ds[0] !== 2) {
    const b = E(ds[0] === d ? ds[1] : ds[0]);
    for (let i = 0; i <= 8; i++) { const t = i / 16, u = 1 - t; out.push({ x: u * u * a.x + t * t * b.x, y: u * u * a.y + t * t * b.y }); }
  } else out.push(a, { x: 0, y: 0 });
  return out;
}
function trace(g: G, pts: Pt[], f = 1, reverse = false) {
  const p = reverse ? [...pts].reverse() : pts, k = f * (p.length - 1), n = Math.floor(k);
  g.moveTo(p[0].x, p[0].y);
  for (let i = 1; i <= n; i++) g.lineTo(p[i].x, p[i].y);
  if (n < p.length - 1) { const q = k - n; g.lineTo(p[n].x + (p[n + 1].x - p[n].x) * q, p[n].y + (p[n + 1].y - p[n].y) * q); }
}
function stroke(g: G, color: string, w: number, cap: CanvasLineCap = 'butt') { g.lineWidth = w; g.strokeStyle = color; g.lineCap = cap; g.lineJoin = 'round'; g.stroke(); }

/** Ein Rohrstück um (0,0). wet: 0..1 wie weit die Flüssigkeit von `from` aus gelaufen ist. */
export function pipe(g: G, mask: number, s: number, t: number, wet = 0, from = 3, liquid = 0) {
  const ds = bits(mask), paths = ds.map((d) => half(mask, d, s));
  const all = (color: string, w: number) => { g.beginPath(); for (const p of paths) trace(g, p); stroke(g, color, w); circle(g, 0, 0, ds.length > 2 ? w / 2 : 0, color, 0); };
  all(C.ink, s * 0.4); all(C.metal, s * 0.4 - 10); all('#dfe9ee', s * 0.22);
  if (wet > 0) {
    const L = LIQ[liquid], run = () => {
      g.beginPath();
      ds.forEach((d, i) => {
        if (d === from) trace(g, paths[i], Math.min(1, wet * 2));
        else if (wet > 0.5) trace(g, paths[i], Math.min(1, wet * 2 - 1), true);
      });
    };
    run(); stroke(g, L.c, s * 0.22);
    if (wet > 0.5 && ds.length > 2) circle(g, 0, 0, s * 0.11, L.c, 0);
    // Muster: Wasser = Wellenstriche, Saft = Punkte; bewegt sich mit der Strömung
    g.save(); run();
    g.setLineDash(liquid ? [0.1, s * 0.17] : [s * 0.09, s * 0.14]); g.lineDashOffset = -t * s * 0.5 * (1);
    stroke(g, liquid ? '#fff0c2' : C.white, liquid ? s * 0.1 : s * 0.05, 'round');
    g.restore();
  }
  for (const d of ds) at(g, (DX[d] * s) / 2, (DY[d] * s) / 2, () => box(g, -s * 0.07, -s * 0.23, s * 0.07 - 1, s * 0.46, 4, C.yellow, 3.5), (d - 1) * Math.PI / 2);
  if (ds.length > 2) circle(g, 0, 0, s * 0.07, C.yellow, 3.5);
}

export function drop(g: G, x: number, y: number, r: number, liquid: number) {
  g.beginPath(); g.moveTo(x, y - r * 1.6); g.quadraticCurveTo(x + r * 1.2, y - r * 0.1, x + r, y + r * 0.2);
  g.arc(x, y + r * 0.2, r, 0, Math.PI); g.quadraticCurveTo(x - r * 1.2, y - r * 0.1, x, y - r * 1.6); g.closePath();
  ink(g, LIQ[liquid].c, Math.max(2, r * 0.2));
  if (r > 8) {
    if (liquid) for (const [dx, dy] of [[-0.35, 0], [0.3, 0.45], [0.2, -0.35]]) circle(g, x + dx * r, y + dy * r, r * 0.16, C.white, 0);
    else line(g, [x - r * 0.55, y + r * 0.35, x - r * 0.2, y + r * 0.1, x + r * 0.15, y + r * 0.35, x + r * 0.55, y + r * 0.1], C.white, r * 0.18);
  }
}

/** Quelle: Tank mit Sichtfenster und Hahn; Anschluss rechts bei (0,0). */
export function source(g: G, x: number, y: number, s: number, t: number, liquid: Liquid) {
  const h = Math.min(s * 0.86, 140);
  at(g, x, y, () => {
    box(g, -46, -s * 0.13, 46, s * 0.26, 4, C.metal);
    box(g, -132, -h / 2, 94, h, 18, liquid ? C.yellow : C.red);
    circle(g, -85, 4, Math.min(34, h * 0.32), C.cream);
    drop(g, -85, 8 + Math.sin(t * 3) * 2, Math.min(17, h * 0.16), liquid);
    box(g, -112, -h / 2 - 12, 54, 14, 6, C.metal);
    circle(g, -20, -s * 0.23, 15, liquid ? C.orange : C.blue, 4);
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + t * 0.6; line(g, [-20, -s * 0.23, -20 + Math.cos(a) * 13, -s * 0.23 + Math.sin(a) * 13], C.ink, 3); }
  });
}

/** Ziel; (x,y) = Mitte, s = Kantenlänge, fill 0..1 = wie voll. */
export function target(g: G, kind: TargetKind, x: number, y: number, s: number, t: number, fill: number) {
  at(g, x, y, () => {
    const done = fill >= 1;
    if (done && kind !== 'cat') glow(g, 0, 0, 90, '255,226,120', 0.75);
    switch (kind) {
      case 'flower': {
        const up = fill, droop = (1 - up) * 1.1;
        line(g, [0, 34, 0, 4], C.greenD, 9);
        at(g, 0, 6, () => {
          line(g, [0, 0, 0, -34], C.greenD, 9);
          at(g, 0, -40, () => {
            const col = up > 0.5 ? C.pink : '#c9a58f';
            for (let i = 0; i < 6; i++) { const a = i * 1.047 + (done ? t * 0.8 : 0), r = 13 + 6 * up; circle(g, Math.cos(a) * r, Math.sin(a) * r, 9 + 5 * up, col, 3.5); }
            circle(g, 0, 0, 13, C.yellow, 3.5); face(g, 0, 0, 0.7, done);
          });
        }, droop + (done ? Math.sin(t * 3) * 0.1 : 0));
        at(g, 14, 22, () => { g.beginPath(); g.ellipse(0, 0, 17, 8, -0.4 + droop * 0.6, 0, 7); ink(g, C.green, 3.5); });
        poly(g, [-34, 30, 34, 30, 26, 66, -26, 66], C.orange); box(g, -39, 24, 78, 13, 5, C.red, 4);
        break;
      }
      case 'tub': {
        // Aufgeschnitten gezeichnet: Wasser steigt innen bis knapp unter den Rand, die Ente schwimmt obenauf
        const wall = () => { g.beginPath(); g.moveTo(-58, 0); g.quadraticCurveTo(-56, 52, -34, 52); g.lineTo(34, 52); g.quadraticCurveTo(56, 52, 58, 0); g.closePath(); }, wy = 50 - fill * 36, bob = done ? Math.sin(t * 3) * 1.5 : 0;
        for (const d of [-1, 1]) circle(g, d * 34, 58, 8, C.yellow, 4);
        wall(); ink(g, C.cream, 0); g.save(); wall(); g.clip(); if (fill > 0) { g.fillStyle = C.waterL; g.fillRect(-60, wy, 120, 60); } g.restore();
        at(g, 0, Math.min(wy - 5, 34) + bob, () => { circle(g, 0, 0, 16, C.yellow, 4); circle(g, 12, -17, 11, C.yellow, 4); poly(g, [21, -18, 33, -14, 21, -10], C.orange, 3); circle(g, 15, -20, 2.6, C.ink, 0); }, done ? Math.sin(t * 2) * 0.06 : 0);
        if (fill > 0) { g.save(); wall(); g.clip(); g.fillStyle = 'rgba(70,180,232,.75)'; g.fillRect(-60, wy + bob, 120, 60); g.restore(); }
        wall(); ink(g, null, 6); for (const d of [-1, 1]) box(g, d * 58 - 11, -5, 22, 11, 5, C.metal, 4);
        if (done) for (let i = 0; i < 4; i++) circle(g, -42 + i * 9, wy - 3 - (i % 2) * 6, 5 + (i % 3), 'rgba(255,255,255,.9)', 2.5);
        break;
      }
      case 'fountain': {
        if (fill > 0) for (const d of [-1, 0, 1]) for (let i = 0; i < 6; i++) {
          const u = (i / 6 + t * 0.9 + d * 0.11) % 1, px = d * u * 58, py = -18 - Math.sin(u * Math.PI * (d ? 1 : 0.5)) * (d ? 44 : 52) * fill;
          circle(g, px, py, 7 - u * 2, C.water, 2);
        }
        box(g, -9, -20, 18, 50, 4, C.metal);
        g.beginPath(); g.moveTo(-30, -18); g.lineTo(30, -18); g.quadraticCurveTo(24, 2, 0, 2); g.quadraticCurveTo(-24, 2, -30, -18); g.closePath(); ink(g, C.purple, 4);
        circle(g, 0, -27, 9, C.yellow, 4); for (const d of [-22, 0, 22]) circle(g, d, 40, 6, C.yellow, 3);
        g.beginPath(); g.moveTo(-58, 24); g.lineTo(58, 24); g.quadraticCurveTo(48, 62, 0, 62); g.quadraticCurveTo(-48, 62, -58, 24); g.closePath(); ink(g, C.purple);
        box(g, -62, 18, 124, 14, 7, fill > 0.5 ? C.water : C.metal, 4);
        break;
      }
      case 'fish': {
        g.save(); g.beginPath(); g.arc(0, 4, 52, 0, 7); g.clip();
        g.fillStyle = C.cream; g.fillRect(-60, -60, 120, 130);
        const wy = 56 - fill * 90; g.fillStyle = C.waterL; g.fillRect(-60, wy, 120, 130);
        box(g, -40, 44, 80, 18, 8, C.wood, 3);
        g.restore();
        const fx = done ? Math.sin(t * 2) * 20 : 0, dir = done && Math.cos(t * 2) < 0 ? -1 : 1, fy = Math.max(30 - fill * 34, -4);
        at(g, fx, fy, () => { poly(g, [-14, 0, -30, -13, -30, 13], C.orange, 3.5); g.beginPath(); g.ellipse(0, 0, 20, 14, 0, 0, 7); ink(g, C.orange, 4); circle(g, 8, -4, 3, C.ink, 0); }, 0, dir, 1);
        circle(g, 0, 4, 52, null, 6); box(g, -32, -55, 64, 13, 6, C.blue, 4);
        g.beginPath(); g.arc(0, 4, 40, 3.5, 4.3); g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.7)'; g.stroke();
        break;
      }
      case 'wheel': {
        poly(g, [-30, 60, 0, 0, 30, 60], null, 9, false);
        at(g, 0, 0, () => {
          for (let i = 0; i < 8; i++) at(g, 0, 0, () => { line(g, [0, 0, 44, 0], C.woodD, 9); box(g, 38, -12, 20, 24, 5, C.red, 4); }, i * 0.785);
          circle(g, 0, 0, 34, null, 8, C.woodD); circle(g, 0, 0, 12, C.yellow, 4);
        }, done ? t * 2.6 : fill * 1.5);
        box(g, -46, 56, 92, 12, 6, fill > 0.5 ? C.water : C.wood, 4);
        break;
      }
      case 'can': {
        line(g, [28, -2, 58, -28], C.ink, 20); line(g, [28, -2, 58, -28], C.green, 11); box(g, 48, -42, 24, 14, 5, C.greenD, 4);
        g.beginPath(); g.arc(-14, -20, 30, Math.PI * 0.95, Math.PI * 2.05); g.lineWidth = 15; g.strokeStyle = C.ink; g.stroke(); g.lineWidth = 6; g.strokeStyle = C.greenD; g.stroke();
        box(g, -50, -20, 82, 76, 16, C.green);
        box(g, -32, -6, 46, 50, 12, C.cream, 4);
        if (fill > 0) { g.fillStyle = C.water; g.fillRect(-29, 41 - 44 * fill, 40, 44 * fill); }
        face(g, -9, 14, 1.1, done);
        if (done) for (let i = 0; i < 3; i++) drop(g, 62 + i * 7, -20 + ((t * 50 + i * 22) % 60), 4, 0);
        break;
      }
      case 'glass': {
        const gl = () => { g.beginPath(); g.moveTo(-36, -40); g.lineTo(36, -40); g.lineTo(27, 56); g.lineTo(-27, 56); g.closePath(); };
        line(g, [4, 40, 20, -58, 38, -64], C.ink, 14); line(g, [4, 40, 20, -58, 38, -64], C.red, 6);
        gl(); ink(g, 'rgba(255,255,255,.65)', 0);
        if (fill > 0) { g.save(); gl(); g.clip(); g.fillStyle = C.orange; g.fillRect(-40, 56 - 82 * fill, 80, 90); for (let i = 0; i < 6; i++) circle(g, -20 + (i * 17) % 42, 50 - ((i * 23 + t * 14) % Math.max(10, 70 * fill)), 4, '#fff0c2', 0); g.restore(); }
        gl(); ink(g, null, 6);
        line(g, [-24, -28, -18, 40], 'rgba(255,255,255,.75)', 6);
        at(g, -36, -40, () => { circle(g, 0, 0, 20, C.yellow, 4); for (let i = 0; i < 6; i++) line(g, [0, 0, Math.cos(i) * 15, Math.sin(i) * 15], C.cream, 3); });
        face(g, 0, 18, 1, done);
        break;
      }
      case 'cat': {
        const wet = fill > 0.3, jump = wet ? Math.abs(Math.sin(t * 11)) * 12 : 0;
        box(g, -60, 34, 120, 24, 12, C.purple);
        at(g, 0, -jump, () => {
          g.beginPath(); g.ellipse(6, 20, 45, wet ? 20 : 25, 0, 0, 7); ink(g, C.wood);
          line(g, wet ? [46, 14, 60, -30] : [46, 24, 56, 40, 16, 40], C.ink, 17); line(g, wet ? [46, 14, 60, -30] : [46, 24, 56, 40, 16, 40], C.wood, 8);
          poly(g, [-48, -4, -44, -34, -26, -14], C.wood); poly(g, [-18, -14, 0, -34, 4, -4], C.wood);
          circle(g, -22, 6, 28, C.wood);
          if (wet) { for (const d of [-1, 1]) { circle(g, -22 + d * 11, 1, 8, C.white, 3); circle(g, -22 + d * 11, 1, 3, C.ink, 0); } circle(g, -22, 19, 6, C.redD, 3); }
          else { for (const d of [-1, 1]) line(g, [-22 + d * 16, 3, -22 + d * 11, 7, -22 + d * 6, 3], C.ink, 3.5); poly(g, [-26, 13, -18, 13, -22, 18], C.pink, 2.5); }
        });
        if (!wet) for (let i = 0; i < 3; i++) { const u = (t * 0.4 + i / 3) % 1; g.globalAlpha = 1 - u; line(g, [14 + u * 30, -20 - u * 36, 26 + u * 30, -20 - u * 36, 14 + u * 30, -8 - u * 36, 26 + u * 30, -8 - u * 36], C.blueD, 3.5); g.globalAlpha = 1; }
        // Schirm-Zeichen: Die Katze mag kein Wasser
        circle(g, 44, -46, 22, C.white, 4); drop(g, 44, -44, 9, 0); line(g, [30, -60, 58, -32], C.red, 7);
        break;
      }
    }
  }, 0, s / 140);
}
function face(g: G, x: number, y: number, k: number, happy: boolean) {
  for (const d of [-1, 1]) circle(g, x + d * 6 * k, y - 3 * k, 2.4 * k, C.ink, 0);
  g.beginPath(); if (happy) g.arc(x, y + 1 * k, 5 * k, 0.2, Math.PI - 0.2); else { g.moveTo(x - 4 * k, y + 5 * k); g.lineTo(x + 4 * k, y + 5 * k); }
  g.lineWidth = 2.4 * k; g.strokeStyle = C.ink; g.lineCap = 'round'; g.stroke();
}
