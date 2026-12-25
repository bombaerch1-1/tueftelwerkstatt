import type { MachineLevel } from './puzzle';
import { Sim, inst, type Placed } from './sim';
import { rng } from '../core/util';
/** Lässt einen Aufbau ohne Grafik laufen. Rückgabe: Sekunden bis zum Ziel oder null. */
export function run(p: Placed[], secs = 18): number | null { const s = new Sim(p.map(inst)); while (s.t < secs && !s.over) { s.step(); if (s.won) return s.t; } return null; }
/** Prüft: Lösung klappt (auch leicht verschoben), jedes Lösungsteil ist nötig, ohne Teile passiert nichts. */
export function audit(l: MachineLevel, seed = 'a', n = 5): string | null {
  const t = run([...l.f, ...l.s]); if (t === null) return 'Lösung funktioniert nicht';
  if (t > 14) return 'dauert zu lange';
  if (run(l.f) !== null) return 'löst sich ohne Teile';
  for (let i = 0; i < l.s.length; i++) if (l.s.length > 1 && run([...l.f, ...l.s.filter((_, k) => k !== i)]) !== null) return `Teil ${l.s[i][0]} ist überflüssig`;
  const r = rng(seed); for (let i = 0; i < n; i++) { const j = (q: Placed): Placed => [q[0], q[1] + (r.next() - 0.5) * 5, q[2] + (r.next() - 0.5) * (['basket', 'button'].includes(q[0]) ? 0 : 3)]; if (run([...l.f.map(j), ...l.s.map(j)]) === null) return 'wacklig'; }
  return null;
}
