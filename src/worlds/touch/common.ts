import type { G, Gesture, Pt, PuzzleCtx } from '../../core/types';
import { C, at, box, circle, ink, poly, rr, star } from '../../core/art';
import type { Rng } from '../../core/util';

/** Eine Tätigkeit in der Werkstatt. k = Sekunden seit dem Lösen (0 = noch nicht gelöst). */
export interface Act {
  update(dt: number): void;
  draw(g: G, t: number, k: number): void;
  down(p: Pt): boolean;
  move(p: Pt): void;
  up(p: Pt): void;
  hint(): Gesture | null;
  done(): boolean;
}
export type Make = (ctx: PuzzleCtx, n: number, tier: number, r: Rng) => Act;

export const tapG = (x: number, y: number): Gesture => ({ kind: 'tap', at: { x, y } });
export const dragG = (...path: Pt[]): Gesture => ({ kind: 'drag', path });

export const SHAPES = ['round', 'square', 'triangle', 'star', 'hex', 'heart'] as const;
export type Shape = (typeof SHAPES)[number];
export const SHAPE_COL: Record<Shape, string> = { round: C.red, square: C.blue, triangle: C.yellow, star: C.purple, hex: C.green, heart: C.pink };
export function shape(g: G, k: Shape, x: number, y: number, r: number, fill?: string | null, lw = 5) {
  if (k === 'round') return circle(g, x, y, r, fill, lw);
  if (k === 'square') { rr(g, x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7, r * 0.18); return ink(g, fill, lw); }
  if (k === 'star') return star(g, x, y, r * 1.2, fill ?? 'rgba(0,0,0,0)', lw);
  if (k === 'triangle') return poly(g, [x, y - r * 1.1, x + r * 1.05, y + r * 0.75, x - r * 1.05, y + r * 0.75], fill, lw);
  if (k === 'hex') { const p: number[] = []; for (let i = 0; i < 6; i++) p.push(x + Math.cos((i * Math.PI) / 3) * r * 1.05, y + Math.sin((i * Math.PI) / 3) * r * 1.05); return poly(g, p, fill, lw); }
  g.beginPath(); g.moveTo(x, y + r * 0.95);
  g.bezierCurveTo(x - r * 1.6, y - r * 0.1, x - r * 0.8, y - r * 1.35, x, y - r * 0.4);
  g.bezierCurveTo(x + r * 0.8, y - r * 1.35, x + r * 1.6, y - r * 0.1, x, y + r * 0.95);
  g.closePath(); ink(g, fill, lw);
}
/** Gerundete Holzplatte als Unterlage. */
export function plank(g: G, x: number, y: number, w: number, h: number) {
  box(g, x, y + 10, w, h, 30, C.woodD); box(g, x, y, w, h, 30, C.wood);
  g.strokeStyle = 'rgba(168,113,61,.6)'; g.lineWidth = 4; g.lineCap = 'round';
  for (let i = 1; i < h / 70; i++) { g.beginPath(); g.moveTo(x + 30 + ((i * 97) % 120), y + i * 70); g.lineTo(x + w - 40 - ((i * 53) % 150), y + i * 70); g.stroke(); }
}
export function smiley(g: G, x: number, y: number, s: number, open = false) {
  for (const d of [-1, 1]) { g.fillStyle = C.ink; g.beginPath(); g.arc(x + d * s * 0.32, y - s * 0.18, s * 0.11, 0, 7); g.fill(); }
  g.beginPath(); g.arc(x, y + s * 0.02, s * 0.34, 0.25, Math.PI - 0.25);
  if (open) { g.closePath(); ink(g, C.redD, 3); } else ink(g, null, Math.max(3, s * 0.09));
}
export function arrowArc(g: G, x: number, y: number, r: number, dir: number, t: number) {
  at(g, x, y, () => {
    const a0 = -2.4, a1 = -0.7;
    g.beginPath(); g.arc(0, 0, r, a0, a1); g.lineWidth = 16; g.lineCap = 'round'; g.strokeStyle = C.ink; g.stroke(); g.lineWidth = 8; g.strokeStyle = C.white; g.stroke();
    const a = a1; at(g, Math.cos(a) * r, Math.sin(a) * r, () => poly(g, [-18, -4, 18, -4, 0, 24], C.white, 4), a);
  }, Math.sin(t * 3) * 0.06, dir, 1);
}
