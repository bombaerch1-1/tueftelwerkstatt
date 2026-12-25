import { describe, expect, it } from 'vitest';
import world, { machineLevel } from '../src/worlds/machine';
import { audit } from '../src/machine/check';
describe('Maschinen: jede Lösung ist robust und jedes Teil nötig', () => {
  for (const t of [1, 2, 3]) it(`Stufe ${t}`, () => { const bad = world.levels.filter((l) => l.tier === t).map((l) => [l.id, audit(machineLevel(l), 'test', 12)]).filter((q) => q[1]); expect(bad).toEqual([]); });
});
