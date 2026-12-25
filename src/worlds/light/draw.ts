// Gezeichnete Teile der Licht-Welt, Feldgröße 130 um (0,0).
import type { G } from '../../core/types';
import { C, at, box, circle, glow, ink, line, poly, rr, star } from '../../core/art';
import type { TargetKind } from './gen';

export const colorOf = (c: number) => ['#888888', '#ff5a4a', '#4fdc6a', '#ffe13a', '#4d8dff', '#ff62e0', '#45e4ee', '#fff3a8'][c];

/** Farbzeichen: Rot = Kreis, Grün = Dreieck, Blau = Quadrat. Mischfarben zeigen beide Zeichen. */
export function shapes(g: G, mask: number, x: number, y: number, r: number, filled = mask) {
  const list = [1, 2, 4].filter((b) => mask & b);
  list.forEach((b, i) => {
    const cx = x + (i - (list.length - 1) / 2) * r * 2.4, fill = filled & b ? colorOf(b) : C.cream;
    if (b === 1) circle(g, cx, y, r, fill, 4);
    else if (b === 2) poly(g, [cx, y - r * 1.15, cx + r * 1.15, y + r * 0.85, cx - r * 1.15, y + r * 0.85], fill, 4);
    else box(g, cx - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8, 3, fill, 4);
  });
}
export function drawMirror(g: G, o: number, spin: number, split: boolean, lit: boolean) {
  if (split) box(g, -48, -48, 96, 96, 20, 'rgba(166,224,250,.25)', 4);
  if (lit) glow(g, 0, 0, 52, '255,255,255', 0.45);
  at(g, 0, 0, () => {
    box(g, -60, -13, 120, 26, 11, split ? 'rgba(166,224,250,.55)' : C.wood, 5);
    box(g, -52, -7, 104, 14, 6, split ? 'rgba(255,255,255,.35)' : C.sky, 3);
    if (split) for (let i = -2; i <= 2; i++) line(g, [i * 21 - 5, 4, i * 21 + 5, -4], C.white, 5);
    else { line(g, [-40, -2, -14, -2], C.white, 4); line(g, [-4, -2, 6, -2], C.white, 4); }
    circle(g, 0, 0, 9, C.yellow, 4);
  }, (o === 0 ? -Math.PI / 4 : Math.PI / 4) + spin * (o === 0 ? 1 : -1) * Math.PI / 2);
}
export function drawSocket(g: G, t: number, hot: boolean) {
  rr(g, -52, -52, 104, 104, 24); g.fillStyle = hot ? 'rgba(255,243,168,.45)' : 'rgba(143,214,191,.22)'; g.fill();
  g.setLineDash([15, 11]); g.lineDashOffset = -t * 20; g.lineWidth = 6; g.strokeStyle = hot ? C.glow : C.mint; g.stroke(); g.setLineDash([]);
  line(g, [-18, 0, 18, 0], C.mint, 8); line(g, [0, -18, 0, 18], C.mint, 8);
}
export function drawWall(g: G, v: number) {
  if (v === 0) { poly(g, [-50, 14, -38, -34, -6, -48, 36, -38, 52, 4, 40, 42, -30, 46], C.metalD); line(g, [-28, -24, -6, -34, 14, -30], 'rgba(255,255,255,.5)', 6); line(g, [8, -4, 20, 12, 14, 28], C.ink, 4); circle(g, -20, 18, 7, C.dark, 0); }
  else if (v === 1) { for (const [x, y, c] of [[-50, 4, C.red], [4, 4, C.blue], [-23, -48, C.green]] as const) { box(g, x, y, 46, 44, 9, c); line(g, [x + 9, y + 11, x + 24, y + 11], 'rgba(255,255,255,.55)', 5); } }
  else { box(g, -52, -46, 104, 96, 14, C.woodD); for (const y of [-16, 16]) line(g, [-52, y, 52, y], C.ink, 4); for (const y of [-31, 0, 32]) { line(g, [-36, y, 14, y], C.wood, 8); circle(g, 36, y, 5, C.metal, 3); } }
}
export function drawTorch(g: G, d: number, color: number, t: number) {
  at(g, 0, 0, () => {
    box(g, -52, -24, 66, 48, 13, color === 7 ? C.red : colorOf(color));
    poly(g, [10, -28, 46, -40, 46, 40, 10, 28], C.metal);
    g.beginPath(); g.ellipse(46, 0, 10, 38, 0, 0, 7); ink(g, colorOf(color), 4);
    box(g, -26, -34, 24, 12, 5, C.yellow, 4); line(g, [-40, -10, -12, -10], 'rgba(255,255,255,.55)', 6);
    glow(g, 50, 0, 30 + Math.sin(t * 6) * 4, color === 7 ? '255,243,168' : '255,255,255', 0.8);
  }, (d * Math.PI) / 2);
  if (color !== 7) shapes(g, color, -DIRX[d] * 26, -DIRY[d] * 26, 13);
}
const DIRX = [1, 0, -1, 0], DIRY = [0, 1, 0, -1];
export function drawGem(g: G, on: boolean, t: number) {
  if (on) glow(g, 0, 0, 58, '255,240,150', 0.9);
  at(g, 0, 0, () => star(g, 0, 0, on ? 34 : 28, on ? C.yellow : '#9d94c9', 5), on ? t * 1.5 : Math.sin(t * 2) * 0.15);
  if (on) circle(g, -8, -9, 5, C.white, 0);
}
export function drawFilter(g: G, color: number, lit: boolean) {
  if (lit) glow(g, 0, 0, 62, '255,255,255', 0.35);
  g.save(); g.globalAlpha *= 0.7; circle(g, 0, 0, 40, colorOf(color), 0); g.restore();
  circle(g, 0, 0, 44, null, 13, C.ink); circle(g, 0, 0, 44, null, 6, C.metal);
  shapes(g, color, 0, 2, 17);
}
export function drawPrism(g: G, lit: boolean, t: number) {
  if (lit) glow(g, 0, 0, 70 + Math.sin(t * 4) * 5, '255,255,255', 0.6);
  poly(g, [0, -50, 48, 36, -48, 36], 'rgba(200,238,255,.88)', 6);
  line(g, [-6, -28, -28, 20], C.white, 7); line(g, [8, -20, 24, 22], '#ff8b7a', 5); line(g, [1, -10, 10, 24], '#6fe08a', 5); line(g, [-6, 4, -2, 24], '#6aa8ff', 5);
}

export function drawTarget(g: G, look: TargetKind, on: boolean, need: number, got: number, t: number) {
  if (on) glow(g, 0, 0, 90 + Math.sin(t * 5) * 6, '255,240,150', 0.75);
  box(g, -56, -56, 112, 112, 26, on ? '#fff0bd' : '#6a609c', 5);
  at(g, 0, need ? -10 : 0, () => {
    switch (look) {
      case 'solar': {
        const hop = on ? Math.sin(t * 12) * 3 : 0;
        box(g, -34, -40, 68, 24, 4, C.blueD, 4); for (const x of [-12, 11]) line(g, [x, -38, x, -18], C.sky, 3); line(g, [0, -16, 0, -6], C.ink, 5);
        box(g, -40, -8 + hop, 80, 32, 14, C.red);
        for (const x of [-24, 24]) at(g, x, 28, () => { circle(g, 0, 0, 15, C.dark, 4); line(g, [-9, 0, 9, 0], C.cream, 3); line(g, [0, -9, 0, 9], C.cream, 3); }, on ? t * 9 : 0);
        for (const x of [-14, 14]) circle(g, x, 6 + hop, on ? 6 : 4, on ? C.white : C.ink, on ? 3 : 0);
        break;
      }
      case 'crystal':
        box(g, -34, 26, 68, 14, 5, C.wood, 4);
        poly(g, [-14, 28, -34, -2, -20, -22, -6, -4], on ? '#ff9fd0' : '#9aa6c8', 4);
        poly(g, [-10, 28, -18, -24, 2, -46, 20, -22, 14, 28], on ? '#8ff0ff' : '#aab7d8', 4);
        poly(g, [10, 28, 16, -2, 34, -16, 34, 12], on ? '#c8a2ff' : '#8f9abc', 4);
        line(g, [-6, -20, -2, 16], C.white, 5);
        if (on) for (let i = 0; i < 3; i++) star(g, [-34, 32, 26][i], [-34, -36, 20][i], 6 + Math.sin(t * 7 + i * 2) * 4, C.white, 2);
        break;
      case 'owl': {
        const hop = on ? Math.abs(Math.sin(t * 6)) * 6 : 0;
        line(g, [-40, 38, 40, 38], C.woodD, 11);
        at(g, 0, -hop, () => {
          g.beginPath(); g.ellipse(0, 6, 32, 34, 0, 0, 7); ink(g, C.wood, 4);
          poly(g, [-30, -14, -30, -40, -10, -22], C.woodD, 4); poly(g, [30, -14, 30, -40, 10, -22], C.woodD, 4);
          for (const d of [-1, 1]) {
            circle(g, d * 14, -10, 14, C.cream, 4);
            if (on) { circle(g, d * 14, -10, 7, C.ink, 0); circle(g, d * 14 + 2, -13, 2.5, C.white, 0); } else line(g, [d * 14 - 8, -11, d * 14, -6, d * 14 + 8, -11], C.ink, 4);
            if (on) at(g, d * 30, 2, () => { g.beginPath(); g.ellipse(d * 6, 0, 8, 20, 0, 0, 7); ink(g, C.woodD, 4); }, -d * (0.7 + Math.sin(t * 14) * 0.5));
          }
          poly(g, [-6, 0, 6, 0, 0, 12], C.orange, 3); line(g, [-10, 22, -5, 27, 0, 22, 5, 27, 10, 22], C.cream, 3);
        });
        if (!on) { const q = (t * 0.6) % 1; g.save(); g.globalAlpha *= 1 - q; line(g, [24 + q * 14, -36 - q * 8, 36 + q * 14, -36 - q * 8, 24 + q * 14, -24 - q * 8, 36 + q * 14, -24 - q * 8], C.white, 4); g.restore(); }
        break;
      }
      case 'plant': {
        const s = on ? 1 : 0.6, sway = on ? Math.sin(t * 3) * 3 : 0;
        line(g, [0, 16, sway, -28 * s], C.greenD, 8);
        for (const d of [-1, 1]) { g.beginPath(); g.ellipse(d * 15, on ? 0 : 6, 15, 7, d * (on ? -0.5 : 0.5), 0, 7); ink(g, C.green, 3); }
        if (on) { for (let i = 0; i < 6; i++) { const a = t + (i * Math.PI) / 3; circle(g, sway + Math.cos(a) * 15, -30 + Math.sin(a) * 15, 11, C.pink, 3); } circle(g, sway, -30, 10, C.yellow, 3); }
        else { g.beginPath(); g.ellipse(0, -20, 9, 12, 0, 0, 7); ink(g, C.green, 3); }
        poly(g, [-28, 14, 28, 14, 20, 42, -20, 42], C.orange, 4); box(g, -32, 10, 64, 12, 4, C.redD, 4);
        break;
      }
      case 'moon':
        box(g, -26, 30, 52, 12, 5, C.blueD, 4);
        g.beginPath(); g.arc(0, -4, 36, 0.9, Math.PI * 2 - 0.3); g.quadraticCurveTo(-3, -9, 22.4, 24.2); g.closePath(); ink(g, on ? '#ffe04a' : C.metal, 4);
        if (on) { line(g, [-24, -6, -17, -2, -10, -6], C.ink, 3.5); star(g, 28, -20, 8 + Math.sin(t * 6) * 3, C.orange, 3); star(g, 34, 14, 6, C.orange, 2); } else circle(g, -18, -6, 3.5, C.ink, 0);
        break;
      case 'fish': {
        box(g, -40, -34, 80, 72, 24, on ? C.waterL : '#8e9cc0', 4); line(g, [-30, -26, 30, -26], C.white, 4);
        const x = on ? Math.sin(t * 2) * 12 : 0, f = on && Math.cos(t * 2) < 0 ? -1 : 1;
        at(g, x, on ? 4 + Math.sin(t * 5) * 3 : 18, () => { poly(g, [-12, 0, -26, -12, -26, 12], C.orange, 3); g.beginPath(); g.ellipse(0, 0, 17, 12, 0, 0, 7); ink(g, C.orange, 3); circle(g, 8, -3, 3, C.ink, 0); }, 0, f, 1);
        if (on) for (let i = 0; i < 3; i++) { const q = (t * 0.7 + i / 3) % 1; circle(g, -18 + i * 16, 20 - q * 44, 4, null, 2, C.white); }
        break;
      }
    }
  });
  if (need) { box(g, -44, 30, 88, 34, 14, C.cream, 4); shapes(g, need, 0, 47, 11, got & need); }
}
