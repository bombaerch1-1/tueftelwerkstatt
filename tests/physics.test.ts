import { describe, expect, it } from 'vitest';
import { S, Sim, WATER, inst, type Placed } from '../src/machine/sim';
import { Sim as Ride } from '../src/free/vehicles/sim';
import { EXAMPLES } from '../src/free/vehicles/model';

const go = (p: Placed[], secs: number, at?: (s: Sim) => void, when = 0) => { const s = new Sim(p.map(inst)); while (s.t < secs) { s.step(); if (at && s.t >= when) { at(s); at = undefined; } } return s; };
const y = (s: Sim, id: string) => s.parts.find((p) => p.def.id === id)!.bodies[0].getPosition().y * S;
const x = (s: Sim, id: string) => s.parts.find((p) => p.def.id === id)!.bodies[0].getPosition().x * S;
const POOL: Placed = ['pool', 500, 590], TOP = 546;

describe('Schwimmen und Sinken', () => {
  it.each([['wood', 22, 1], ['rubber', 24, 0.8], ['ping', 18, 0.25]] as const)('%s taucht so tief ein, wie die Dichte es verlangt', (id, r, den) => {
    // Kreis näherungsweise über die Höhe: eingetauchter Anteil = Dichte / Wasserdichte
    expect(y(go([POOL, [id, 500, 420]], 8), id)).toBeCloseTo(TOP - r + (den / WATER) * 2 * r, -1);
  });
  it.each(['steel', 'bowl', 'weight'])('%s sinkt auf den Grund', (id) => expect(y(go([POOL, [id, 500, 420]], 8), id)).toBeGreaterThan(590));
  it('Badewanne schwimmt, auch mit Stahlkugel – die Bowlingkugel versenkt sie', () => {
    const tub = (...q: Placed[]) => go([POOL, ['tub', 500, 510], ...q], 8);
    expect(y(tub(), 'tub')).toBeLessThan(525);
    const s = tub(['steel', 500, 470]); expect(y(s, 'tub')).toBeLessThan(565); expect(y(s, 'steel')).toBeLessThan(590);
    expect(y(tub(['bowl', 500, 380]), 'tub')).toBeGreaterThan(590);
  });
  it('Badewanne unter dem Hahn: Wasserspiegel steigt, Ente schwimmt aufrecht auf, Stahl bleibt unten, Überschuss läuft über', () => {
    const run = (id: string, t: number) => go([['tap', 250, 300], ['tub', 250, 607], [id, 285, 590]], t);
    const a = run('duck', 1), b = run('duck', 12), duck = b.parts[2].bodies[0];
    expect(b.parts[1].w).toBe(1); expect(y(b, 'duck')).toBeLessThan(y(a, 'duck') - 30); expect(Math.cos(duck.getAngle())).toBeGreaterThan(0.9);
    expect(y(run('steel', 12), 'steel')).toBeGreaterThan(615);
    expect(b.dyn.filter((d) => d.u.kind === 'drop').some((d) => Math.abs(d.b.getPosition().x * S - 250) > 85)).toBe(true);
    expect(b.dyn.filter((d) => d.u.kind === 'drop').length).toBeLessThan(30);
  });
  it('Im vollen Eimer schwimmt die Ente', () => expect(y(go([['tap', 594, 200], ['bucket', 600, 605], ['duck', 600, 440]], 12), 'duck')).toBeLessThan(600));
});
describe('Energie', () => {
  it('ohne Wasser bleibt das Wasserrad stehen und die Lampe geht aus', () => { const s = go([['tap', 570, 200], ['waterwheel', 600, 400], ['lamp', 760, 600]], 13, (q) => { expect(q.parts[2].on).toBe(true); q.parts[0].on = false; }, 4); expect(s.parts[2].on).toBe(false); });
  it('ohne Wind macht das Windrad keinen Strom', () => { const s = go([['fanR', 200, 400], ['windwheel', 400, 400], ['robo', 560, 595]], 7, (q) => { expect(q.parts[2].on).toBe(true); q.parts[0].on = false; }, 4); expect(s.parts[2].on).toBe(false); });
  it('eine Lampe kann sich nicht über die Solarzelle selbst versorgen', () => { const s = go([['battery', 300, 600], ['lamp', 500, 600], ['solar', 700, 600]], 6, (q) => { expect(q.parts[2].on).toBe(true); q.parts[0].def = { ...q.parts[0].def, step: undefined }; q.parts[0].on = false; }, 3); expect(s.parts[1].on).toBe(false); });
  it('Wände halten den Wind auf', () => { const p: Placed[] = [['fanR', 300, 360], ['ping', 450, 360]]; expect(x(go(p, 1), 'ping')).toBeGreaterThan(550); expect(Math.abs(x(go([...p, ['block', 385, 360]], 1), 'ping') - 450)).toBeLessThan(5); });
});
it('Mond: kein Wasser und keine Luft; Unterwasser: keine Pfützen', () => {
  const flyer = EXAMPLES.find((e) => e.name === 'Ballonflieger')!.v;
  for (const th of [3, 4]) { const r = new Ride(flyer, th); for (let q = -300; q < 300; q += 0.5) expect(r.water(q)).toBeNull(); }
  expect(new Ride(flyer, 3).wind('balloon')).toBe(0); expect(new Ride(flyer, 0).wind('balloon')).toBeGreaterThan(0);
});
