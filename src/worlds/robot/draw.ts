import type { G } from '../../core/types';
import { C, at, box, circle, gear, glow, ink, line, poly, rr, screw, star } from '../../core/art';
import type { Dir, Token } from './logic';

export const MARK_COL = [C.red, C.blue, C.purple];
/** Gleiches Zeichen für Schlüssel/Tür bzw. Schalter/Tor. */
export function mark(g: G, i: number, x: number, y: number, r: number, fill: string = C.cream) {
  if (i === 0) circle(g, x, y, r, fill, 4);
  else if (i === 1) box(g, x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7, 3, fill, 4);
  else poly(g, [x, y - r * 1.1, x + r, y + r * 0.8, x - r, y + r * 0.8], fill, 4);
}
export const ANGLE: Record<Dir, number> = { U: 0, R: Math.PI / 2, D: Math.PI, L: -Math.PI / 2 };
export function arrow(g: G, x: number, y: number, s: number, d: Dir, fill: string, jump = false) {
  at(g, x, jump ? y - s * 0.14 : y, () => poly(g, [0, -30, 27, -2, 11, -2, 11, 28, -11, 28, -11, -2, -27, -2], fill, 5), ANGLE[d], (s / 60) * (jump ? 0.82 : 1));
  if (jump) { g.beginPath(); g.arc(x, y + s * 0.95, s * 0.6, Math.PI * 1.25, Math.PI * 1.75); g.lineWidth = 7; g.strokeStyle = C.ink; g.lineCap = 'round'; g.stroke(); }
}
export function loopSign(g: G, x: number, y: number, s: number, times: number, col: string = C.white) {
  at(g, x, y, () => {
    g.beginPath(); g.arc(0, -8, 20, -0.6, 4.3); g.lineWidth = 13; g.strokeStyle = C.ink; g.lineCap = 'round'; g.stroke(); g.lineWidth = 6; g.strokeStyle = col; g.stroke();
    poly(g, [-2, -36, 20, -31, 6, -15], col, 4);
    for (let i = 0; i < times; i++) circle(g, (i - (times - 1) / 2) * 20, 28, 8, col, 4);
  }, 0, s / 80);
}
export function claw(g: G, x: number, y: number, s: number) {
  at(g, x, y, () => {
    line(g, [0, -34, 0, -10], C.ink, 12); line(g, [0, -34, 0, -10], C.metal, 5);
    for (const d of [-1, 1]) { line(g, [0, -10, d * 24, 4, d * 14, 26], C.ink, 15); line(g, [0, -10, d * 24, 4, d * 14, 26], C.yellow, 7); }
    circle(g, 0, -10, 10, C.metal, 4);
  }, 0, s / 70);
}
export function card(g: G, t: Token, x: number, y: number, active: boolean, inLoop: boolean) {
  if (inLoop) box(g, x - 52, y - 45, 104, 90, 8, C.orange, 0);
  const loop = t === 'L2' || t === 'L3';
  box(g, x - 46, y - 40, 92, 80, 18, active ? C.glow : loop || t === 'E' ? C.orange : C.cream);
  if (loop) loopSign(g, x, y - 1, 74, t === 'L2' ? 2 : 3);
  else if (t === 'E') line(g, [x - 12, y - 26, x + 14, y - 26, x + 14, y + 26, x - 12, y + 26], C.ink, 11);
  else if (t === 'G') claw(g, x, y + 2, 62);
  else if (t.length === 2) arrow(g, x, y + 4, 52, t[1] as Dir, C.purple, true);
  else arrow(g, x, y, 58, t as Dir, C.blue);
}
export function goalItem(g: G, kind: number, x: number, y: number, s: number, t: number) {
  glow(g, x, y, s * 0.62, '255,226,120', 0.8);
  at(g, x, y + Math.sin(t * 3 + kind) * 4, () => {
    if (kind % 3 === 0) { box(g, -18, -32, 36, 62, 8, C.green); box(g, -9, -41, 18, 11, 3, C.metal); poly(g, [4, -18, -11, 4, 0, 4, -4, 20, 11, -4, 0, -4], C.yellow, 3); }
    else if (kind % 3 === 1) at(g, 0, 0, () => { box(g, -8, -16, 16, 48, 7, C.metal); g.beginPath(); g.arc(0, -24, 20, -0.9, Math.PI + 0.9); ink(g, C.metal, 5); circle(g, 0, -34, 8, C.cream, 4); }, 0.7);
    else gear(g, 0, 0, 30, 8, t, C.yellow, 5);
  }, 0, s / 90);
}
export function crate(g: G, x: number, y: number, s: number) {
  const h = s * 0.4;
  box(g, x - h, y - h, h * 2, h * 2, 8, C.wood);
  line(g, [x - h + 10, y - h + 10, x + h - 10, y + h - 10], C.woodD, 10); line(g, [x + h - 10, y - h + 10, x - h + 10, y + h - 10], C.woodD, 10);
  rr(g, x - h + 8, y - h + 8, h * 2 - 16, h * 2 - 16, 4); ink(g, null, 4);
}
export function parcel(g: G, x: number, y: number, s: number) {
  const h = s * 0.27;
  box(g, x - h, y - h * 0.8, h * 2, h * 1.7, 8, C.pink);
  line(g, [x, y - h * 0.8, x, y + h * 0.9], C.cream, 9); line(g, [x - h, y, x + h, y], C.cream, 9);
  circle(g, x - 8, y - h * 0.9, 8, C.cream, 4); circle(g, x + 8, y - h * 0.9, 8, C.cream, 4);
}
export function wall(g: G, x: number, y: number, s: number) {
  const h = s * 0.46;
  box(g, x - h, y - h, h * 2, h * 2, 12, C.metalD); box(g, x - h, y - h, h * 2, h * 1.75, 12, C.metal);
  screw(g, x - h + 14, y - h + 14, 6); screw(g, x + h - 14, y + h - 26, 6, 2);
}
export function door(g: G, x: number, y: number, s: number, id: number, open: boolean) {
  const h = s * 0.45;
  if (open) { box(g, x - h, y - h, 14, h * 2, 5, MARK_COL[id]); return; }
  box(g, x - h, y - h, h * 2, h * 2, 14, MARK_COL[id]); mark(g, id, x, y - 6, s * 0.17); line(g, [x, y + s * 0.18, x, y + s * 0.3], C.ink, 9);
}
export function gate(g: G, x: number, y: number, s: number, id: number, open: boolean) {
  const h = s * 0.45;
  for (let i = 0; i < 4; i++) { const bx = x - h + 6 + (i * (h * 2 - 12)) / 3; line(g, [bx, y - h, bx, open ? y - h + 14 : y + h], C.ink, 15); line(g, [bx, y - h, bx, open ? y - h + 14 : y + h], MARK_COL[id], 7); }
  box(g, x - h, y - h - 2, h * 2, 14, 5, C.dark);
  if (!open) mark(g, id, x, y + 4, s * 0.17);
}
export function keyPic(g: G, x: number, y: number, s: number, id: number, t: number) {
  at(g, x, y + Math.sin(t * 3 + id) * 3, () => {
    line(g, [6, 0, 36, 0, 36, 16], C.ink, 17); line(g, [22, 0, 22, 12], C.ink, 15); line(g, [6, 0, 36, 0, 36, 16], MARK_COL[id], 7); line(g, [22, 0, 22, 12], MARK_COL[id], 6);
    circle(g, -14, 0, 24, MARK_COL[id]); mark(g, id, -14, 0, 11);
  }, -0.4, s / 100);
}
export function plate(g: G, x: number, y: number, s: number, id: number, down: boolean) {
  box(g, x - s * 0.36, y - s * 0.36, s * 0.72, s * 0.72, 16, C.dark);
  circle(g, x, y + (down ? 2 : -4), s * 0.27, MARK_COL[id]); mark(g, id, x, y + (down ? 2 : -4), s * 0.12);
}
export function belt(g: G, x: number, y: number, s: number, d: Dir, t: number) {
  const h = s / 2 - 2;
  box(g, x - h, y - h, h * 2, h * 2, 6, C.dark, 3);
  g.save(); rr(g, x - h, y - h, h * 2, h * 2, 6); g.clip();
  at(g, x, y, () => { const o = (t * 40) % (s / 2); for (let i = -2; i < 3; i++) { const yy = i * (s / 2) - o; line(g, [-s * 0.22, yy + 14, 0, yy - 6, s * 0.22, yy + 14], C.yellow, 9); } }, ANGLE[d]);
  g.restore();
}
export function pit(g: G, x: number, y: number, s: number) {
  const h = s * 0.47;
  box(g, x - h, y - h, h * 2, h * 2, 20, '#0f2029');
  g.beginPath(); g.ellipse(x, y + h * 0.35, h * 0.7, h * 0.35, 0, 0, 7); g.fillStyle = C.dark; g.fill();
  line(g, [x - h * 0.5, y - h * 0.6, x + h * 0.5, y - h * 0.6], C.metalD, 5);
}
export function target(g: G, x: number, y: number, s: number, t: number) {
  g.setLineDash([14, 10]); circle(g, x, y, s * 0.4, 'rgba(238,143,168,.3)', 6, C.redD); g.setLineDash([]);
  star(g, x, y, s * 0.14 + Math.sin(t * 4) * 3, C.yellow, 3);
}
