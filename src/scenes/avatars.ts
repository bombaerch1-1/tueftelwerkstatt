import type { G } from '../core/types';
import { C, at, circle, line, poly } from '../core/art';
/** Vier Tiergesichter als Profile: Fuchs, Bär, Frosch, Katze. */
export function avatar(g: G, i: number, x: number, y: number, r: number) {
  at(g, x, y, () => {
    const col = [C.orange, C.wood, C.green, C.purple][i % 4];
    if (i === 0 || i === 3) for (const d of [-1, 1]) poly(g, [d * 38, -4, d * 36, -52, d * 6, -34], col);
    if (i === 1) for (const d of [-1, 1]) { circle(g, d * 30, -30, 15, col); circle(g, d * 30, -30, 6, C.cream, 0); }
    if (i === 2) for (const d of [-1, 1]) circle(g, d * 22, -34, 17, col);
    circle(g, 0, 0, 42, col);
    if (i !== 2) { g.save(); g.beginPath(); g.arc(0, 0, 39, 0, 7); g.clip(); circle(g, 0, 26, i === 0 ? 34 : 24, C.cream, 0); g.restore(); }
    for (const d of [-1, 1]) { if (i === 2) circle(g, d * 22, -32, 14, C.cream, 4); circle(g, d * (i === 2 ? 22 : 16), i === 2 ? -31 : -7, 6.5, C.ink, 0); }
    if (i !== 2) circle(g, 0, 10, 6, C.ink, 0);
    g.beginPath(); g.arc(0, 12, i === 2 ? 22 : 12, 0.3, Math.PI - 0.3); g.lineWidth = 4; g.strokeStyle = C.ink; g.stroke();
    if (i === 3) for (const d of [-1, 1]) { line(g, [d * 18, 10, d * 36, 6], C.ink, 3); line(g, [d * 18, 16, d * 36, 18], C.ink, 3); }
  }, 0, r / 42);
}
export const AVATAR_NAMES = ['Fuchs', 'Bär', 'Frosch', 'Katze'];
