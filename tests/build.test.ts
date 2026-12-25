import { describe, expect, it } from 'vitest';
import { bounds } from '../src/worlds/build/kit';
import { T1 } from '../src/worlds/build/tier1';
import { T2 } from '../src/worlds/build/tier2';
import { T3 } from '../src/worlds/build/tier3';

// Kein Modell darf aus einem Klotz plus Kleinkram bestehen.
describe.each([['Stufe 1', T1, 5, 0.65], ['Stufe 2', T2, 7, 0.56], ['Stufe 3', T3, 7, 0.46]] as const)('Modelle %s', (_n, list, min, max) => {
  it.each(list.map((m) => [m.name, m] as const))('%s', (_x, m) => {
    expect(m.parts.length).toBeGreaterThanOrEqual(min);
    // Anteil an der Summe aller Teileflächen
    const a = m.parts.map(bounds).map((q) => q.w * q.h), sum = a.reduce((p, q) => p + q, 0); expect(Math.max(...a) / sum).toBeLessThan(max);
    // Verweise zeigen auf vorhandene, andere Teile; niemand wartet im Kreis
    const done = new Set<number>(); for (let k = 0; k < m.parts.length; k++) m.parts.forEach((p, i) => { expect(p.on === undefined || (p.on !== i && !!m.parts[p.on])).toBe(true); if ((p.after ?? []).every((a) => done.has(a))) done.add(i); }); expect(done.size).toBe(m.parts.length);
  });
});
