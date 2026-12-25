import { describe, expect, it } from 'vitest';
import { S, Sim, WATER, inst, links, type Placed, type Wire } from '../src/machine/sim';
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
    expect(b.fluid.p.some((d) => Math.abs(d.x - 250) > 85)).toBe(true);
    expect(b.fluid.p.length).toBeLessThan(250);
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

describe('Freies Wasser', () => {
  // Zwei Wände bilden ein Becken; der Hahn läuft 8 s, danach beruhigt sich das Wasser
  const fill = (...q: Placed[]) => go([['wall', 500, 590], ['wall', 672, 590], ['tap', 580, 250], ...q], 16, (s) => { s.parts[2].on = false; }, 5);
  it('steht ruhig und waagerecht, nichts verschwindet', () => {
    const s = fill(), c = s.fluid.p, top = [520, 560, 600, 640].map((X) => Math.min(...c.filter((d) => Math.abs(d.x - X) < 16).map((d) => d.y)));
    expect(c.length).toBeGreaterThan(80); expect(Math.max(...top) - Math.min(...top)).toBeLessThan(12); expect(Math.max(...c.map((d) => Math.hypot(d.vx, d.vy)))).toBeLessThan(0.6);
    expect(c.every((d) => d.x > 500 && d.x < 672 && d.y < 656)).toBe(true);
  });
  it.each(['wood', 'duck', 'ping'])('%s schwimmt auf', (id) => { const s = fill([id, 610, 600]), t = Math.min(...s.fluid.p.map((d) => d.y)); expect(Math.abs(y(s, id) - t)).toBeLessThan(26); });
  it('Stahl bleibt unten', () => expect(y(fill(['steel', 610, 600]), 'steel')).toBeGreaterThan(625));
  it('Pumpe senkt den Beckenspiegel', () => expect(go([['battery', 760, 600], ['pump', 560, 520], POOL], 6).parts[2].w).toBeLessThan(0.8));
});
describe('Jeder Gegenstand löst aus, was er auslösen müsste', () => {
  const all = ['steel', 'rubber', 'wood', 'ping', 'beach', 'bowl', 'duck', 'crate', 'weight', 'domino', 'cart', 'tub', 'boat'];
  for (const g of ['cat', 'bell', 'star', 'button']) it.each([...all, 'pendR'])(`${g} durch %s`, (id) => { const s = go([[g, 600, g === 'button' ? 633 : 605], [id, id === 'pendR' ? 600 : 604, id === 'pendR' ? 455 : 400]], 4); expect(g === 'button' ? s.parts[0].on : s.parts[0].done).toBe(true); });
  it.each(all.slice(0, 10))('Korb fängt %s', (id) => expect(go([['basket', 600, 610], [id, 602, 420]], 4).parts[0].done).toBe(true));
  it('ein Luftballon weckt die Katze nicht, Wasser schon', () => { expect(go([['cat', 600, 610], ['balloon', 600, 520]], 3).parts[0].done).toBe(false); expect(go([['cat', 600, 610], ['tap', 594, 300]], 5).parts[0].done).toBe(true); });
});
describe('Kabel, Schalter, Relais', () => {
  const run = (p: Placed[], w: [number, number, ('i' | 'c')?][], secs = 1, at?: (s: Sim) => void) => { const q = p.map(inst), s = new Sim(q, undefined, undefined, links(q, w.map(([a, b, k]) => [q[a], q[b], k ?? 'i'] as Wire))); while (s.t < 0.5) s.step(); at?.(s); while (s.t < 0.5 + secs) s.step(); return s; };
  const far: Placed[] = [['battery', 100, 600], ['switch0', 500, 600], ['lamp', 900, 600]];
  it('offener Schalter trennt, geschlossener leitet', () => { expect(run(far, [[0, 1], [1, 2]]).parts[2].on).toBe(false); expect(run(far, [[0, 1], [1, 2]], 1, (s) => far && s.parts[1].def.touch!(s, s.parts[1])).parts[2].on).toBe(true); });
  it('ohne Kabel reicht der Strom nicht so weit', () => expect(run(far, []).parts[2].on).toBe(false));
  it('Schalter in der Nähe wird von selbst dazwischengeschaltet', () => { const n: Placed[] = [['battery', 300, 600], ['switch0', 420, 600], ['lamp', 540, 600]]; expect(run(n, []).parts[2].on).toBe(false); expect(run(n.map((q) => (q[0] === 'switch0' ? ['switch1', q[1], q[2]] : q)), []).parts[2].on).toBe(true); });
  const rel = (id: string): Placed[] => [['battery', 100, 600], ['button', 300, 633], [id, 500, 400], ['battery', 700, 600], ['lamp', 900, 600]], W: [number, number, ('i' | 'c')?][] = [[1, 2, 'c'], [3, 2, 'i'], [2, 4, 'i']];
  it('Relais: der kleine Steuerstrom schaltet den großen, das Umkehr-Relais andersherum', () => {
    const press = (s: Sim) => s.parts[1].def.touch!(s, s.parts[1]);
    expect(run(rel('relay'), W).parts[4].on).toBe(false); expect(run(rel('relay'), W, 1, press).parts[4].on).toBe(true);
    expect(run(rel('relayN'), W).parts[4].on).toBe(true); expect(run(rel('relayN'), W, 1, press).parts[4].on).toBe(false);
  });
  it('Relais ohne Hauptstrom liefert nichts', () => expect(run(rel('relay'), [W[0], W[2]].concat([]), 1, (s) => { s.wires = s.wires.filter((w) => w[1] !== s.parts[2] || w[2] === 'c'); s.parts[1].def.touch!(s, s.parts[1]); }).parts[4].on).toBe(false));
});

describe('Überlaufen erst am Rand', () => {
  // Erster Tropfen, der über den Rand läuft (ohne Quelle), und der Abstand des Spiegels zum Rand in diesem Moment
  const first = (l: Placed[], gap: (s: Sim) => number) => { const s = new Sim(l.map(inst)); while (s.t < 16) { s.step(); if (s.fluid.p.some((d) => !d.src)) return gap(s); } return null; };
  it('Wanne, Eimer und Becken', () => {
    const tub = first([['tap', 494, 250], ['tub', 500, 607]], (s) => { const w = s.parts[1]; return 84 - 9 - w.w * 72; });
    const bucket = first([['tap', 594, 200], ['bucket', 600, 605]], (s) => 92 - s.parts[1].a * 74);
    const pool = first([['tap', 420, 250], ['tap', 560, 250], POOL], (s) => 107 - s.parts[2].w * 105 - s.parts[2].dy);
    for (const d of [tub, bucket, pool]) { expect(d).not.toBeNull(); expect(d!).toBeGreaterThanOrEqual(-3); expect(d!).toBeLessThan(8); }
  });
});
