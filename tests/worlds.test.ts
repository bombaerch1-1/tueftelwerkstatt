import { describe, expect, it } from 'vitest';
import { worlds } from '../src/registry';
import { play } from './bot';

// Einzelne Welt testen: WORLD=water npx vitest run tests/worlds.test.ts
const only = process.env.WORLD;
for (const w of worlds.filter((x) => !only || x.id === only)) {
  describe(`Welt ${w.id}`, () => {
    it('hat eindeutige IDs und alle drei Stufen', () => {
      expect(new Set(w.levels.map((l) => l.id)).size).toBe(w.levels.length);
      for (const t of [1, 2, 3]) expect(w.levels.some((l) => l.tier === t)).toBe(true);
      for (const l of w.levels) expect(w.intro(l).length).toBeGreaterThan(3);
    });
    it(`alle ${w.levels.length} Level sind mit den Hinweisen lösbar`, () => {
      const bad: string[] = [];
      for (const l of w.levels) { const r = play(w, l); if (!r.won) bad.push(`${l.id}: ${r.error ?? `nach ${r.moves} Zügen nicht gelöst`}`); }
      expect(bad).toEqual([]);
    });
    it('verzeiht ungenaue Finger (±18 px)', () => {
      const bad = w.levels.filter((_, i) => i % 3 === 0).filter((l) => !play(w, l, 140, 18).won).map((l) => l.id);
      expect(bad).toEqual([]);
    });
  });
}
