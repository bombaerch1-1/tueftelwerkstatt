import type { G, LevelInfo, World } from '../../core/types';
import { MachinePuzzle, machineIntro, type MachineLevel } from '../../machine/puzzle';
import { Inst } from '../../machine/sim';
import { PARTS } from '../../machine/parts';
import { hand } from './hand';
import mined from './mined.json';

const all: MachineLevel[][] = [0, 1, 2].map((i) => [...hand[i], ...((mined as unknown as MachineLevel[][])[i] ?? [])]);
const levels: LevelInfo[] = all.flatMap((ls, i) => ls.map((_, n) => ({ id: `machine-${i + 1}-${n + 1}`, tier: (i + 1) as 1 | 2 | 3, n: n + 1 })));
export const machineLevel = (l: LevelInfo) => all[l.tier - 1][l.n - 1];
type WithThumb = World & { thumb(g: G, l: LevelInfo, x: number, y: number, s: number, done: boolean): void };
const world: WithThumb = {
  id: 'machine', title: 'Verrückte Maschinen', color: '#8fc9c1', dark: '#2f7d77', levels,
  intro: (l) => machineIntro(machineLevel(l)),
  create: (l, ctx) => new MachinePuzzle(machineLevel(l), l.tier, l.id, ctx),
  /** Kachelbild = was am Ende passieren soll. */
  thumb(g, l, x, y, s) {
    const goals = [...new Set(machineLevel(l).f.map((p) => p[0]).filter((i) => PARTS[i].goal))].slice(0, 2);
    goals.forEach((id, i) => { const d = PARTS[id], k = (s * (goals.length > 1 ? 0.62 : 0.95)) / Math.max(d.w, d.h); g.save(); g.translate(x + (goals.length > 1 ? (i - 0.5) * s * 0.62 : 0), y); g.scale(k, k); const q = new Inst(d, 0, 0); if (id === 'flower') q.a = 1; d.draw(g, q, 0.3); g.restore(); });
  },
  icon(g, x, y, s, t) {
    g.save(); g.translate(x, y); g.scale(s / 170, s / 170); const k = (t * 0.45) % 1, q = new Inst(PARTS.basket, 0, 0);
    g.save(); g.translate(-22, -8); PARTS.rampR.draw(g, q, t); g.restore(); g.save(); g.translate(66, 48); PARTS.basket.draw(g, q, t); g.restore();
    const x0 = k < 0.7 ? -100 + (k / 0.7) * 160 : 60 + (k - 0.7) * 30, y0 = k < 0.7 ? -70 + (k / 0.7) * 50 : -20 + ((k - 0.7) / 0.3) ** 2 * 66;
    g.translate(x0, y0); g.rotate(k * 9); PARTS.rubber.draw(g, q, t); g.restore();
  },
};
export default world;
