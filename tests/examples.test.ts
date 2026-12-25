import { expect, it } from 'vitest';
import { EXAMPLES, MORE } from '../src/free/machine/examples';
import { Sim, inst, links, type Wire } from '../src/machine/sim';
it.each(EXAMPLES.map((e, i) => [i, e] as const))('Schaumaschine %i erreicht alle Ziele', (_, e) => {
  const s = new Sim(e.map(inst)); while (!s.won && s.t < 18) s.step();
  expect(s.goals.filter((g) => !g.done).map((g) => g.def.id)).toEqual([]);
});
it.each(MORE.map((e, i) => [i, e] as const))('Verkabelte Schaumaschine %i erreicht alle Ziele', (_, e) => {
  const p = e.b.map(inst), s = new Sim(p, undefined, undefined, links(p, e.w.map(([a, b, k]) => [p[a], p[b], k] as Wire)), 1420); while (!s.won && s.t < 25) s.step();
  expect(s.goals.filter((g) => !g.done).map((g) => g.def.id)).toEqual([]);
});
