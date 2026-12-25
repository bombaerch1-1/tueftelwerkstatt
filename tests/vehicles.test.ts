import { describe, expect, it } from 'vitest';
import { rng } from '../src/core/util';
import { EXAMPLES, comps, copy, drawVehicle, randomVehicle, settle, thumb, type Vehicle } from '../src/free/vehicles/model';
import { PARTS } from '../src/free/vehicles/parts';
import { Sim, THEMES } from '../src/free/vehicles/sim';
import { fakeG } from './bot';

function run(v: Vehicle, theme: number, secs: number, go = 1, act = false) {
  const s = new Sim(v, theme); s.go = go; let rescues = 0;
  for (let i = 0; i < secs * 60; i++) { if (act && i % 240 === 60) s.trigger(); s.step(); rescues += s.events.filter((e) => e.k === 'rescue').length; s.events.length = 0; if (!Number.isFinite(s.x + s.y + s.angle)) throw new Error('NaN'); }
  return { s, rescues };
}
describe('Fahrzeuge erfinden', () => {
  it('hat viele eindeutige Teile', () => { expect(PARTS.length).toBeGreaterThan(55); expect(new Set(PARTS.map((p) => p.id)).size).toBe(PARTS.length); });
  it('150 Zufallsfahrzeuge fahren ohne Fehler', () => {
    const d: number[] = []; let res = 0; const slow: string[] = [];
    for (let i = 0; i < 150; i++) { const v = randomVehicle(rng('zufall' + i), i % 3 === 0), q = run(v, i % 6, 20, 1, i % 2 === 0); d.push(q.s.x); res += q.rescues; if (q.s.x < 25) slow.push(`${i}/${THEMES[i % 6].id}:${q.s.x.toFixed(0)}m r${q.rescues} ${v.map((c) => c.p).join(',')}`); }
    d.sort((a, b) => a - b); console.log('min/median/max', d[0], d[75], d[149], 'Rettungen', res, slow);
    expect(d[0]).toBeGreaterThan(8); expect(d[15]).toBeGreaterThan(25);
  });
  it('jedes Beispiel kommt in jeder Landschaft weit, vor und zurück', () => {
    const bad: string[] = [], log: string[] = [];
    for (const e of EXAMPLES) THEMES.forEach((t, i) => { const a = run(copy(e.v), i, 25), b = run(copy(e.v), i, 20, -1); log.push(`${e.name} ${t.id} ${a.s.x.toFixed(0)} r${a.rescues} | ${b.s.x.toFixed(0)} r${b.rescues}`); if (a.s.x < 60 || b.s.x > -35 || a.rescues > 2) bad.push(log[log.length - 1]); });
    console.log(log.join('\n')); expect(bad).toEqual([]);
  });
  it('Rettung stellt umgekippte Fahrzeuge wieder auf', () => {
    for (const e of EXAMPLES) { const s = new Sim(copy(e.v), 0); for (let i = 0; i < 60; i++) s.step(); s.pose(s.x, -3, Math.PI); let r = 0; for (let i = 0; i < 480; i++) { s.step(); r += s.events.filter((q) => q.k === 'freed').length; s.events.length = 0; } expect(r, e.name).toBeGreaterThan(0); expect(Math.abs(Math.sin(s.angle / 2)), e.name).toBeLessThan(0.3); s.go = 1; const x = s.x; for (let i = 0; i < 300; i++) s.step(); expect(s.x - x, e.name).toBeGreaterThan(5); }
  });
  it('lose Teile rutschen zusammen, nichts geht verloren', () => {
    const r = rng('lose');
    for (let i = 0; i < 200; i++) { const v: Vehicle = []; for (let k = 0; k < r.int(1, 20); k++) { const x = r.int(0, 8), y = r.int(0, 4); if (!v.some((c) => c.x === x && c.y === y)) v.push({ x, y, p: r.pick(PARTS).id }); } const n = v.length; settle(v); expect(comps(v).length).toBe(1); expect(new Set(v.map((c) => c.x + 9 * c.y)).size).toBe(n); expect(v.every((c) => c.x >= 0 && c.x < 9 && c.y >= 0 && c.y < 5)).toBe(true); }
  });
  it('zeichnet alle Teile', () => {
    const g = fakeG(); for (const p of PARTS) for (const on of [0, 1]) drawVehicle(g, [{ x: 0, y: 0, p: p.id, c: 2 }, { x: 0, y: 1, p: 'track' }, { x: 1, y: 1, p: 'track' }], { t: 1.3, run: on, on: () => on }); for (const e of EXAMPLES) thumb(g, e.v, 0, 0, 200, 150, 1);
  });
});
