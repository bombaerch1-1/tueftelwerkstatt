import type { G } from '../../core/types';
import { C, at, box, circle, gear, glow, ink, line, poly, star } from '../../core/art';
import { PR, TEETH, outer, type Size } from './gen';

export const COLORS = [C.green, C.red, C.blue] as const;

/** Zahnrad; Größe auch am Muster erkennbar (klein: 1 Punkt, mittel: 3 Löcher, groß: 5 Speichen). */
export function cog(g: G, x: number, y: number, s: Size, rot: number, fill: string = COLORS[s], k = 1) {
  at(g, x, y, () => {
    gear(g, 0, 0, outer(s), TEETH[s], rot, fill, 5, 15);
    at(g, 0, 0, () => {
      if (s === 0) circle(g, 17, 0, 6, C.cream, 3);
      if (s === 1) for (let i = 0; i < 3; i++) circle(g, Math.cos(i * 2.09) * 30, Math.sin(i * 2.09) * 30, 10, C.cream, 4);
      if (s === 2) { for (let i = 0; i < 5; i++) { const a = i * 1.2566; line(g, [0, 0, Math.cos(a) * 52, Math.sin(a) * 52], C.ink, 17); line(g, [0, 0, Math.cos(a) * 52, Math.sin(a) * 52], C.cream, 8); } circle(g, 0, 0, 56, null, 4); }
      circle(g, 0, 0, 13, C.yellow, 4); circle(g, 0, 0, 4, C.ink, 0);
    }, rot);
    g.beginPath(); g.arc(0, 0, PR[s] - 17, 3.5, 4.5); g.lineWidth = 5; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.55)'; g.stroke();
  }, 0, k);
}

export function peg(g: G, x: number, y: number) {
  circle(g, x, y, 24, C.woodD, 4); circle(g, x, y, 13, C.metal, 4); circle(g, x - 4, y - 4, 4, C.white, 0);
}

export function motor(g: G, x: number, y: number, a: number, t: number) {
  // Aufzieh-Kasten mit Kurbelmännchen-Lampe
  box(g, x - 140, y - 50, 120, 100, 18, C.purple);
  box(g, x - 126, y + 50, 26, 16, 5, C.dark); box(g, x - 62, y + 50, 26, 16, 5, C.dark);
  box(g, x - 50, y - 14, 56, 28, 8, C.metal);
  circle(g, x - 88, y, 30, C.cream);
  at(g, x - 88, y, () => { line(g, [0, 0, 24, 0], C.ink, 11); line(g, [0, 0, 24, 0], C.red, 5); circle(g, 25, 0, 9, C.yellow, 4); circle(g, 0, 0, 6, C.ink, 0); }, a * 2);
  poly(g, [x - 98, y - 62, x - 78, y - 62, x - 92, y - 46, x - 70, y - 70, x - 86, y - 68, x - 74, y - 86], C.yellow, 4);
  for (let i = 0; i < 2; i++) { const u = (t * 0.7 + i / 2) % 1; g.globalAlpha = 1 - u; circle(g, x - 124 - u * 8, y - 62 - u * 30, 6 + u * 8, C.white, 2.5); g.globalAlpha = 1; }
}

export function belt(g: G, ax: number, ay: number, bx: number, by: number, move: number) {
  const a = Math.atan2(by - ay, bx - ax), d = Math.hypot(bx - ax, by - ay), r = 24;
  at(g, ax, ay, () => {
    const path = () => { g.beginPath(); g.arc(0, 0, r, Math.PI / 2, Math.PI * 1.5); g.lineTo(d, -r); g.arc(d, 0, r, -Math.PI / 2, Math.PI / 2); g.closePath(); };
    path(); g.lineWidth = 17; g.strokeStyle = C.ink; g.stroke(); g.lineWidth = 9; g.strokeStyle = C.woodD; g.stroke();
    g.save(); path(); g.setLineDash([9, 19]); g.lineDashOffset = -move; g.lineWidth = 7; g.strokeStyle = C.yellow; g.stroke(); g.restore();
  }, a);
}

/** Drehrichtungs-Pfeil (Bogen mit Spitze). dir 1 = im Uhrzeigersinn. */
export function arrow(g: G, x: number, y: number, r: number, dir: number, color: string, phase = 0) {
  at(g, x, y, () => {
    const paint = (lw: number, c: string) => { g.beginPath(); g.arc(0, 0, r, -2.5 + phase, -0.7 + phase); g.lineWidth = lw; g.strokeStyle = c; g.lineCap = 'round'; g.stroke(); };
    paint(17, C.ink); paint(8, color);
    const e = -0.62 + phase, px = Math.cos(e) * r, py = Math.sin(e) * r, tx = -Math.sin(e), ty = Math.cos(e), nx = Math.cos(e), ny = Math.sin(e);
    poly(g, [px + tx * 24, py + ty * 24, px + nx * 17, py + ny * 17, px - nx * 17, py - ny * 17], color, 5);
  }, 0, dir, 1);
}

/** Spielzeugmaschinen, ca. 200x200 um (x,y). a = Winkel der Antriebsachse, on = läuft richtig, mood -1 = falsch herum. */
export function machine(g: G, kind: number, x: number, y: number, a: number, t: number, on: boolean, wrong: boolean) {
  at(g, x, y, () => {
    box(g, -102, -104, 204, 210, 30, on ? '#fff7cf' : C.cream);
    if (on) glow(g, 0, -8, 125, '255,222,100', 0.65);
    box(g, -88, 80, 176, 18, 8, C.wood, 4);
    switch (kind) {
      case 0: { // Karussell
        line(g, [0, 72, 0, -60], C.ink, 14); line(g, [0, 72, 0, -60], C.yellow, 6);
        const hs = [0, 1, 2].map((i) => ({ q: a + i * 2.094, i })).sort((p, q) => Math.sin(p.q) - Math.sin(q.q));
        for (const h of hs) {
          const hx = Math.cos(h.q) * 60, hy = 30 + Math.sin(h.q) * 12 + Math.sin(a * 3 + h.i * 2) * 9, dir = Math.sin(h.q) > 0 ? -1 : 1;
          line(g, [hx, -48, hx, hy], C.metalD, 6);
          at(g, hx, hy, () => { const c = [C.red, C.blue, C.green][h.i]; g.beginPath(); g.ellipse(0, 0, 22, 13, 0, 0, 7); ink(g, c, 4); poly(g, [10, -6, 18, -30, 32, -22, 20, 2], c, 4); circle(g, 22, -22, 2.5, C.ink, 0); line(g, [-12, 9, -16, 22], C.ink, 5); line(g, [10, 9, 14, 22], C.ink, 5); }, 0, dir, 1);
        }
        box(g, -80, 64, 160, 16, 8, C.red, 4);
        poly(g, [-86, -48, 0, -92, 86, -48], C.red); for (let i = -2; i <= 2; i++) circle(g, i * 34, -47, 11, i % 2 ? C.yellow : C.white, 3.5);
        poly(g, [0, -92, 0, -102, 24, -97, 0, -91], C.green, 3);
        break;
      }
      case 1: { // Windmühle
        poly(g, [-44, 80, -28, -20, 28, -20, 44, 80], C.paper); poly(g, [-36, -20, 0, -54, 36, -20], C.red);
        box(g, -14, 46, 28, 34, 12, C.woodD, 4);
        at(g, 0, -22, () => { for (let i = 0; i < 4; i++) at(g, 0, 0, () => { line(g, [0, 0, 74, 0], C.ink, 7); box(g, 22, 0, 52, 24, 4, i % 2 ? C.yellow : C.blue, 4); line(g, [40, 2, 40, 22], C.ink, 2.5); line(g, [56, 2, 56, 22], C.ink, 2.5); }, i * Math.PI / 2); circle(g, 0, 0, 11, C.red, 4); }, a);
        break;
      }
      case 2: { // Uhr
        circle(g, -48, -66, 22, C.yellow); circle(g, 48, -66, 22, C.yellow);
        circle(g, 0, -4, 78, C.red); circle(g, 0, -4, 62, C.white, 4);
        for (let i = 0; i < 12; i++) circle(g, Math.sin(i * 0.5236) * 50, -4 - Math.cos(i * 0.5236) * 50, i % 3 ? 3 : 6, C.ink, 0);
        at(g, 0, -4, () => { line(g, [0, 0, 0, -44], C.ink, 7); }, a);
        at(g, 0, -4, () => { line(g, [0, 0, 0, -28], C.blueD, 10); }, a / 4);
        circle(g, 0, -4, 8, C.yellow, 4);
        line(g, [-40, 66, -52, 82], C.ink, 10); line(g, [40, 66, 52, 82], C.ink, 10);
        break;
      }
      case 3: { // Rührgerät
        box(g, 38, -70, 40, 150, 16, C.mint); box(g, -50, -82, 118, 44, 20, C.mint); circle(g, 48, -60, 9, on ? C.green : C.red, 4);
        line(g, [-10, -40, -10, -10], C.ink, 12);
        const w = Math.cos(a * 3);
        for (const k of [1, 0.5]) { g.beginPath(); g.ellipse(-10, 16, Math.abs(w) * 26 * k + 3, 30, 0, 0, 7); ink(g, null, 5, C.metalD); }
        g.beginPath(); g.moveTo(-76, 24); g.lineTo(56, 24); g.quadraticCurveTo(52, 80, -10, 80); g.quadraticCurveTo(-72, 80, -76, 24); g.closePath(); ink(g, C.pink);
        g.beginPath(); g.ellipse(-10, 24, 66, 9, 0, 0, 7); ink(g, C.yellow, 4);
        if (on) for (let i = 0; i < 5; i++) { const u = (t * 1.3 + i / 5) % 1; circle(g, -10 + (i - 2) * 22 * u, 20 - Math.sin(u * Math.PI) * 34, 6, C.yellow, 2.5); }
        break;
      }
      case 4: { // Kran
        const h = 18 + Math.sin(a) * 34;
        box(g, 40, -66, 26, 146, 5, C.yellow); for (let i = 0; i < 4; i++) line(g, [43, -56 + i * 34, 63, -26 + i * 34], C.ink, 4);
        box(g, -66, -80, 144, 22, 6, C.yellow); box(g, 58, -58, 28, 30, 6, C.red, 4);
        line(g, [-46, -68, -46, h - 22], C.ink, 5);
        at(g, 53, -30, () => { gear(g, 0, 0, 20, 8, 0, C.metal, 4); line(g, [0, 0, 16, 0], C.ink, 5); }, a);
        line(g, [-70, h + 4, -46, h - 22, -22, h + 4], C.ink, 4);
        box(g, -72, h, 52, 44, 6, C.wood); line(g, [-68, h + 4, -24, h + 40], C.woodD, 5);
        if (on) star(g, -46, h + 22, 12, C.yellow, 3, t * 2);
        break;
      }
      case 5: { // Spieluhr
        box(g, -76, 20, 152, 60, 12, C.purple);
        box(g, -52, 36, 104, 28, 14, C.yellow, 4);
        for (let i = 0; i < 9; i++) { const u = (a * 0.6 + i * 0.7) % 6.283, m = Math.sin(u + i); if (Math.cos(u) > -0.2) circle(g, -42 + i * 10.5, 50 + m * 8, 3.4, C.ink, 0); }
        at(g, 0, -20, () => { const k = Math.cos(a * 1.5); line(g, [-6 * k, 20, 0, 38], C.ink, 6); line(g, [8 * k, 20, 0, 38], C.ink, 6); poly(g, [-30 * k, 14, 0, -16, 30 * k, 14], C.pink, 4); circle(g, 0, -26, 13, '#ffd9b0', 4); line(g, [-26 * k, -36, -4, -8, 4, -8, 26 * k, -36], C.ink, 5); });
        if (on) for (let i = 0; i < 4; i++) { const u = (t * 0.5 + i / 4) % 1, nx = (i % 2 ? 1 : -1) * (40 + u * 34), ny = 6 - u * 90; g.globalAlpha = 1 - u * u; circle(g, nx, ny, 8, [C.red, C.blue, C.green, C.orange][i], 3); line(g, [nx + 7, ny, nx + 7, ny - 24, nx + 17, ny - 16], C.ink, 4); g.globalAlpha = 1; }
        break;
      }
      default: { // Ventilator
        box(g, -40, 62, 80, 20, 8, C.blue); line(g, [0, 62, 0, 30], C.ink, 16); line(g, [0, 62, 0, 30], C.blue, 7);
        circle(g, 0, -20, 68, C.white);
        at(g, 0, -20, () => { for (let i = 0; i < 4; i++) at(g, 0, 0, () => { g.beginPath(); g.ellipse(30, 7, 30, 17, 0.35, 0, 7); ink(g, i % 2 ? C.orange : C.blue, 4); }, i * Math.PI / 2); circle(g, 0, 0, 14, C.yellow, 4); }, a * 2);
        for (let i = 0; i < 6; i++) line(g, [0, -20, Math.cos(i * 1.047) * 68, -20 + Math.sin(i * 1.047) * 68], 'rgba(29,58,69,.3)', 3);
        circle(g, 0, -20, 68, null, 7);
        for (let i = 0; i < 3; i++) { const yy = -46 + i * 26, w = on ? Math.sin(t * 14 + i) * 7 : 0; line(g, on ? [-64, yy, -80, yy + w, -96, yy - w] : [-66, yy, -70, yy + 14, -72, yy + 30], [C.red, C.green, C.pink][i], 7); }
        break;
      }
    }
    if (wrong) {
      // falsch herum: die Maschine guckt verdutzt
      circle(g, -70, -72, 24, C.white, 4);
      for (const d of [-1, 1]) circle(g, -70 + d * 9, -77, 4, C.ink, 0);
      line(g, [-81, -61, -75, -66, -69, -61, -63, -66, -59, -62], C.ink, 3.5);
    }
  });
}
