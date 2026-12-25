import { expect, it } from 'vitest';
import { EXAMPLES } from '../src/free/machine/examples';
import { Sim, inst } from '../src/machine/sim';
it.each(EXAMPLES.map((e, i) => [i, e] as const))('Schaumaschine %i erreicht alle Ziele', (_, e) => {
  const s = new Sim(e.map(inst)); while (!s.won && s.t < 18) s.step();
  expect(s.goals.filter((g) => !g.done).map((g) => g.def.id)).toEqual([]);
});
