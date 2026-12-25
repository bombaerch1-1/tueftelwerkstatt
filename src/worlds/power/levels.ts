// Levelaufbau: Schaltungen als echte Graphen (Knoten + Kanten), beschrieben mit kurzen Kürzeln.
import type { LevelInfo, Pt } from '../../core/types';
import { rng } from '../../core/util';
import { CONDUCTORS, DEVICES, INSULATORS, isDevice, type Device, type Kind } from './parts';

export interface Part {
  type: 'battery' | 'fixed' | 'slot' | 'sel';
  pos: Pt;
  kind?: Kind; need?: 'link' | Kind;
  goal?: 'on' | 'off'; catDy?: number;
  /** gewünschte Schalterstellung der Lösung */
  want?: boolean; startClosed?: boolean; or?: boolean; branch?: number;
}
export interface Edge { a: number; b: number; pts: Pt[]; part?: Part }
export interface Board { nodes: number; edges: Edge[]; tray: Kind[]; selPos?: Pt; selStart: number; selWant: number }

/*
 * Kürzel:  Gerätename = fest eingebaut, "?name" = Lücke für dieses Gerät, "?w" = Kabellücke,
 *          "s" = Schalter, "?s" = Schalter einbauen, "bat"/"?bat", "!" hinten = muss AUS bleiben (Katze).
 */
type Spec =
  | { t: 'loop'; at: Partial<Record<'T1' | 'T2' | 'T3' | 'R' | 'D1' | 'D2' | 'D3', string>>; nb?: boolean }
  | { t: 'par'; rungs: string[][]; main?: string; low?: string; nb?: boolean }
  | { t: 'or'; a: string; b: string; dev: string; extra?: string; nb?: boolean }
  | { t: 'sel'; a: string; b: string; main?: string; low?: string; da?: string; nb?: boolean };

const LOOP: Spec[][] = [
  // Stufe 1: ein bis drei Handgriffe, neue Dinge einzeln
  [
    { t: 'loop', at: { T2: '?w', R: 'bulb' } },
    { t: 'loop', at: { T2: '?bulb' } },
    { t: 'loop', at: { R: 'bulb' }, nb: true },
    { t: 'loop', at: { T2: 'bell', D2: '?w' } },
    { t: 'loop', at: { R: '?fan' } },
    { t: 'loop', at: { T2: 's', R: 'bulb' } },
    { t: 'loop', at: { T1: 's', T3: '?w', R: 'fan' } },
    { t: 'loop', at: { T2: '?w', D2: '?w', R: 'led' } },
    { t: 'loop', at: { R: '?radio' }, nb: true },
    { t: 'loop', at: { T2: '?moon', D2: 's' } },
    { t: 'loop', at: { T1: '?w', T3: '?w', R: 'carousel' } },
    { t: 'loop', at: { T2: '?s', R: 'bell' } },
    { t: 'loop', at: { T2: 's', R: '?siren', D2: '?w' } },
    { t: 'loop', at: { T2: '?led', D2: '?w' }, nb: true },
    { t: 'loop', at: { T1: '?w', R: '?carousel', D2: 's' } },
    { t: 'par', rungs: [['bulb'], ['?fan']] },
    { t: 'loop', at: { T2: '?radio', D1: '?w', D3: '?w' } },
    { t: 'par', rungs: [['?moon'], ['bell']], main: 's' },
  ],
  // Stufe 2: Was leitet? Reihe und Verzweigung
  [
    { t: 'loop', at: { T2: '?w', R: 'bulb', D2: '?w' } },
    { t: 'loop', at: { T1: '?w', T3: '?w', R: 'bell', D2: 's' } },
    { t: 'loop', at: { T2: '?w', R: '?fan', D1: '?w', D3: '?w' } },
    { t: 'loop', at: { T1: '?w', T3: '?bulb', R: 's', D2: '?w' } },
    { t: 'loop', at: { T1: '?bulb', T3: '?bell', D2: '?w' } },
    { t: 'loop', at: { T1: 'led', T3: '?moon', R: '?w', D2: '?s' } },
    { t: 'par', rungs: [['?bulb'], ['?bulb']], main: '?w' },
    { t: 'par', rungs: [['s', 'bulb'], ['s', 'fan']] },
    { t: 'par', rungs: [['s', '?radio'], ['?w', 'bell']] },
    { t: 'loop', at: { T1: '?w', T2: '?w', T3: '?w', R: 'carousel', D2: 's' } },
    { t: 'par', rungs: [['?w', 'led'], ['?w', 'moon']], main: 's' },
    { t: 'par', rungs: [['?siren'], ['?fan']], main: '?s', low: '?w' },
    { t: 'loop', at: { T1: 's', T3: 's', R: '?bulb', D2: '?w' } },
    { t: 'par', rungs: [['s', '?carousel'], ['s', '?radio']], main: '?w' },
    { t: 'loop', at: { T1: '?bulb', T3: '?fan', R: '?w', D2: '?s' }, nb: true },
    { t: 'par', rungs: [['bulb'], ['bell'], ['fan']], main: '?w', low: '?w' },
    { t: 'or', a: 's', b: '?w', dev: '?moon', extra: '?w' },
    { t: 'par', rungs: [['?w', '?bulb'], ['s', '?bell']] },
    { t: 'par', rungs: [['s', 'led'], ['s', 'radio'], ['?fan']] },
    { t: 'loop', at: { T1: '?w', T2: 's', T3: '?w', R: '?moon', D2: '?w' } },
    { t: 'par', rungs: [['?w', '?siren'], ['?w', '?carousel']], low: '?s' },
    { t: 'par', rungs: [['?bulb'], ['?led'], ['?moon']], main: '?w', nb: true },
  ],
  // Stufe 3: Logik und Katze
  [
    { t: 'par', rungs: [['s', 'bulb'], ['S', 'siren!']] },
    { t: 'loop', at: { T1: 's', T3: 's', R: '?fan', D1: '?w', D3: '?w' } },
    { t: 'or', a: 's', b: 's', dev: '?bell', extra: '?w' },
    { t: 'sel', a: 'bulb', b: 'siren!', main: '?w' },
    { t: 'par', rungs: [['s', '?led'], ['S', 'radio!'], ['s', '?fan']] },
    { t: 'par', rungs: [['?s', 'moon'], ['S', 'bell!']], main: '?w' },
    { t: 'sel', a: 'siren!', b: 'carousel', main: '?w', low: '?w' },
    { t: 'or', a: '?s', b: '?w', dev: 'fan', extra: '?w', nb: true },
    { t: 'par', rungs: [['s', '?bulb'], ['s', '?bulb'], ['S', 'siren!']], main: '?w' },
    { t: 'sel', a: '?moon', b: 'radio!', main: 's', low: '?w' },
    { t: 'par', rungs: [['S', 'bell!'], ['?w', '?carousel'], ['s', 'led']], low: '?s' },
    { t: 'loop', at: { T1: '?s', T2: '?w', T3: '?s', R: '?bulb', D2: '?w' } },
    { t: 'sel', a: 'fan!', b: '?led', main: '?s', da: '?w' },
    { t: 'par', rungs: [['s', 'led'], ['S', 'siren!'], ['?w', '?radio']] },
    { t: 'or', a: 's', b: 's', dev: '?carousel', extra: '?s', nb: true },
    { t: 'par', rungs: [['S', '?siren!'], ['s', '?moon'], ['?w', '?fan']], main: '?w' },
    { t: 'sel', a: '?bell', b: '?siren!', main: '?w', low: '?s' },
    { t: 'par', rungs: [['s', 'bulb'], ['S', 'radio!'], ['S', 'bell!']], main: '?s', low: '?w' },
    { t: 'sel', a: 'siren!', b: '?carousel', main: '?w', low: '?w', da: '?w', nb: true },
    { t: 'par', rungs: [['?s', '?bulb'], ['S', '?siren!'], ['?s', '?fan']], main: '?w', nb: true },
  ],
];
const P = (x: number, y: number): Pt => ({ x, y });

export function build(level: LevelInfo): Board {
  const spec = LOOP[level.tier - 1][level.n - 1];
  const r = rng(level.id);
  const names: string[] = [];
  const nodeAt = (p: Pt) => { const k = `${p.x},${p.y}`; let i = names.indexOf(k); if (i < 0) i = names.push(k) - 1; return i; };
  const edges: Edge[] = [];
  const tray: Kind[] = [];

  const mk = (tok: string, pos: Pt): Part => {
    const slot = tok.startsWith('?'), off = tok.endsWith('!');
    const name = tok.replace(/[?!]/g, '');
    const kind: Kind | 'w' = name === 's' || name === 'S' ? 'switch' : name === 'bat' ? 'battery' : (name as Kind | 'w');
    const part: Part = { type: kind === 'battery' ? 'battery' : slot ? 'slot' : 'fixed', pos };
    if (kind === 'w') { part.need = 'link'; tray.push(level.tier === 1 ? 'wire' : r.pick(CONDUCTORS)); }
    else if (slot) { part.need = kind; tray.push(kind); }
    else part.kind = kind;
    if (kind === 'switch') { part.startClosed = name === 'S'; part.want = name !== 'S'; }
    if (kind !== 'w' && isDevice(kind)) part.goal = off ? 'off' : 'on';
    return part;
  };
  /** Leitung entlang eines Streckenzugs; Bauteile werden an ihren Positionen eingesetzt. */
  const rail = (pts: Pt[], parts: Part[] = []) => {
    let cur: Pt[] = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], len = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
      const along = (p: Pt) => (p.x - a.x) * ux + (p.y - a.y) * uy;
      const on = parts.filter((p) => Math.abs((p.pos.x - a.x) * uy - (p.pos.y - a.y) * ux) < 1 && along(p.pos) > 0 && along(p.pos) < len).sort((p, q) => along(p.pos) - along(q.pos));
      for (const p of on) {
        const s = P(p.pos.x - ux * 62, p.pos.y - uy * 62), e = P(p.pos.x + ux * 62, p.pos.y + uy * 62);
        cur.push(s); edges.push({ a: nodeAt(cur[0]), b: nodeAt(s), pts: cur }); edges.push({ a: nodeAt(s), b: nodeAt(e), pts: [s, e], part: p });
        cur = [e];
      }
      cur.push(b);
    }
    edges.push({ a: nodeAt(cur[0]), b: nodeAt(cur[cur.length - 1]), pts: cur });
  };
  const bat = mk(spec.nb ? '?bat' : 'bat', P(190, 0));
  if (spec.nb) { bat.type = 'battery'; }
  let selPos: Pt | undefined, selStart = 0, selWant = 0;

  if (spec.t === 'loop') {
    bat.pos.y = 380;
    const pos: Record<string, Pt> = { T1: P(390, 200), T2: P(600, 200), T3: P(820, 200), R: P(1000, 380), D1: P(810, 540), D2: P(590, 540), D3: P(380, 540) };
    // Zwischen D1..D3 bleiben 210 Einheiten Abstand
    const parts = Object.entries(spec.at).map(([k, tok]) => mk(tok!, { ...pos[k] }));
    rail([P(190, 540), P(190, 200), P(1000, 200), P(1000, 540), P(190, 540)], [bat, ...parts]);
  } else if (spec.t === 'par') {
    bat.pos.y = 380;
    const xs = spec.rungs.length === 2 ? [590, 900] : [460, 700, 940];
    const extra: Part[] = [bat];
    if (spec.main) extra.push(mk(spec.main, P(spec.rungs.length === 2 ? 390 : 310, 200)));
    if (spec.low) extra.push(mk(spec.low, P(spec.rungs.length === 2 ? 390 : 310, 560)));
    rail([P(190, 560), P(190, 200), P(xs[0], 200)], extra);
    rail([P(xs[0], 560), P(190, 560)], extra);
    spec.rungs.forEach((rung, i) => {
      const parts = rung.map((tok, k) => mk(tok, P(xs[i], rung.length === 1 ? 380 : k === 0 ? 290 : 470)));
      const off = parts.some((p) => p.goal === 'off');
      for (const p of parts) { if (p.goal === 'off') p.catDy = 0; if (off && (p.kind === 'switch' || p.need === 'switch')) p.want = false; }
      rail([P(xs[i], 200), P(xs[i], 560)], parts);
      if (i) { rail([P(xs[i - 1], 200), P(xs[i], 200)]); rail([P(xs[i], 560), P(xs[i - 1], 560)]); }
    });
  } else if (spec.t === 'or') {
    bat.pos.y = 420;
    rail([P(190, 560), P(190, 270), P(340, 270)], [bat]);
    const a = mk(spec.a, P(530, 190)), b = mk(spec.b, P(530, 360));
    for (const p of [a, b]) if (p.kind === 'switch' || p.need === 'switch') p.or = true;
    rail([P(340, 270), P(340, 190), P(720, 190), P(720, 270)], [a]);
    rail([P(340, 270), P(340, 360), P(720, 360), P(720, 270)], [b]);
    const parts = [mk(spec.dev, P(990, 415))];
    if (spec.extra) parts.push(mk(spec.extra, P(640, 560)));
    rail([P(720, 270), P(990, 270), P(990, 560), P(190, 560)], parts);
  } else {
    bat.pos.y = 420;
    selPos = P(440, 275);
    const extra: Part[] = [bat];
    if (spec.main) extra.push(mk(spec.main, P(315, 275)));
    const a = mk(spec.a, P(750, 188)), b = mk(spec.b, P(750, 372));
    a.catDy = 86; b.catDy = 82;
    rail([P(190, 560), P(190, 275), P(440, 275)], extra);
    edges.push({ a: nodeAt(selPos), b: nodeAt(P(520, 188)), pts: [selPos, P(520, 188)], part: { type: 'sel', pos: P(480, 232), branch: 0 } });
    edges.push({ a: nodeAt(selPos), b: nodeAt(P(520, 372)), pts: [selPos, P(520, 372)], part: { type: 'sel', pos: P(480, 324), branch: 1 } });
    const da = spec.da ? [mk(spec.da, P(1060, 415))] : [];
    rail([P(520, 188), P(1060, 188), P(1060, 560)], [a, ...da]);
    rail([P(520, 372), P(950, 372), P(950, 560)], [b]);
    rail([P(1060, 560), P(950, 560)]);
    const low = spec.low ? [mk(spec.low, P(560, 560))] : [];
    rail([P(950, 560), P(190, 560)], low);
    selWant = a.goal === 'off' ? 1 : 0; selStart = 1 - selWant;
    // Nur das gewünschte Gerät braucht einen Stern, das andere schläft mit der Katze
  }
  for (const e of edges) if (e.part?.want === false && e.part.startClosed === false) e.part.startClosed = true;
  // Ablenker: nichtleitende Dinge (Stufe 2/3), in Stufe 1 ab und zu ein Spielzeug
  const links = edges.filter((e) => e.part?.need === 'link').length;
  const room = 7 - tray.length;
  let decoys = level.tier === 1 ? (level.n > 7 && level.n % 3 === 2 ? 1 : 0) : links ? Math.min(room, level.tier === 2 ? (level.n < 5 ? 2 : 3) : 2) : Math.min(room, 1);
  if (level.tier === 1 && !links && level.n % 2) decoys = 0;
  const ins = r.shuffle(INSULATORS);
  for (let i = 0; i < Math.min(decoys, ins.length); i++) tray.push(ins[i]);
  if (level.tier > 1 && tray.length < 6) {
    const used = new Set<string>(edges.map((e) => e.part?.need ?? e.part?.kind ?? ''));
    tray.push(r.pick(DEVICES.filter((d: Device) => !used.has(d))));
  }
  return { nodes: names.length, edges, tray, selPos, selStart, selWant };
}
