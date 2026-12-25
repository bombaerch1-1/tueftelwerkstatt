// Strahlverfolgung und deterministischer Levelbau für "Licht und Spiegel".
import type { LevelInfo } from '../../core/types';
import { rng, type Rng } from '../../core/util';

/** Richtungen: 0 rechts, 1 unten, 2 links, 3 oben */
export const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
/** Farben als Bitmaske: 1 Rot (Kreis), 2 Grün (Dreieck), 4 Blau (Quadrat); 7 = weiß */
export const WHITE = 7;
export type ItemType = 'torch' | 'mirror' | 'socket' | 'wall' | 'target' | 'gem' | 'splitter' | 'filter' | 'prism';
export type TargetKind = 'solar' | 'crystal' | 'owl' | 'plant' | 'moon' | 'fish';
export interface Item {
  t: ItemType; x: number; y: number;
  o?: number; // 0 = "/", 1 = "\"
  d?: number; // Richtung der Lampe
  color?: number; // Filterfarbe bzw. benötigte Zielfarbe (0 = egal)
  look?: TargetKind;
}
export interface Spot { x: number; y: number; o: number }
export interface Seg { x0: number; y0: number; x1: number; y1: number; color: number }
export interface LightLevel {
  cols: number; rows: number; items: Item[];
  /** Lösung: Ausrichtung je Spiegelplatz (feste Spiegel, Fassungen, Teiler) */
  solution: Spot[];
  tray: number;
  /** Start: Spiegel in Fassungen */
  placed: Spot[];
}
export const reflect = (d: number, o: number) => (o === 0 ? 3 - d : d ^ 1);
export interface Trace { segs: Seg[]; got: Map<number, number>; gems: Set<number>; hit: Set<number> }

/** Der eine, echte Strahlenverfolger – für Spiel, Generator und Hinweise. mirrorAt: Ausrichtung eines Spiegels oder null. */
export function trace(cols: number, rows: number, items: Item[], mirrorAt: (x: number, y: number) => number | null): Trace {
  const grid = new Map<number, Item>(); for (const it of items) grid.set(it.y * cols + it.x, it);
  const segs: Seg[] = [], got = new Map<number, number>(), gems = new Set<number>(), hit = new Set<number>(), seen = new Set<string>();
  const queue: [number, number, number, number][] = items.filter((i) => i.t === 'torch').map((i) => [i.x, i.y, i.d!, i.color || WHITE]);
  while (queue.length) {
    let [x, y, d, color] = queue.shift()!;
    let sx = x, sy = y;
    for (;;) {
      const nx = x + DX[d], ny = y + DY[d];
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) { segs.push({ x0: sx, y0: sy, x1: x + DX[d] * 0.5, y1: y + DY[d] * 0.5, color }); break; }
      x = nx; y = ny;
      const key = `${x},${y},${d},${color}`; if (seen.has(key)) { segs.push({ x0: sx, y0: sy, x1: x, y1: y, color }); break; } seen.add(key);
      const k = y * cols + x, it = grid.get(k);
      const m = mirrorAt(x, y);
      const cut = () => { segs.push({ x0: sx, y0: sy, x1: x, y1: y, color }); sx = x; sy = y; };
      if (m !== null) {
        hit.add(k); cut();
        if (it?.t === 'splitter') queue.push([x, y, reflect(d, m), color]); else d = reflect(d, m);
        continue;
      }
      if (!it || it.t === 'socket') continue;
      if (it.t === 'gem') { gems.add(k); continue; }
      if (it.t === 'target') { got.set(k, (got.get(k) ?? 0) | color); cut(); break; }
      if (it.t === 'filter') { hit.add(k); cut(); color &= it.color!; if (!color) break; continue; }
      if (it.t === 'prism') {
        hit.add(k); cut();
        if (color === WHITE) { queue.push([x, y, (d + 3) % 4, 1], [x, y, d, 2], [x, y, (d + 1) % 4, 4]); break; }
        continue;
      }
      cut(); break; // Klotz oder Lampe
    }
  }
  return { segs, got, gems, hit };
}
export function solvedBy(L: LightLevel, tr: Trace) {
  return L.items.every((it) => {
    const k = it.y * L.cols + it.x;
    if (it.t === 'gem') return tr.gems.has(k);
    if (it.t !== 'target') return true;
    const c = tr.got.get(k) ?? 0;
    return it.color ? c === it.color : c > 0;
  });
}

// ---------- Generator ----------
class Builder {
  items: Item[] = []; solution: Spot[] = []; private used = new Set<number>(); private beam = new Set<number>();
  /** Gerade durchleuchtete Felder (für Sterne und Filter) je Weg */
  straight: { x: number; y: number; d: number }[][] = [];
  constructor(public cols: number, public rows: number, public r: Rng) {}
  inside(x: number, y: number) { return x >= 0 && y >= 0 && x < this.cols && y < this.rows; }
  free(x: number, y: number) { return this.inside(x, y) && !this.used.has(y * this.cols + x); }
  virgin(x: number, y: number) { return this.free(x, y) && !this.beam.has(y * this.cols + x); }
  put(it: Item) { this.used.add(it.y * this.cols + it.x); this.items.push(it); return it; }
  /**
   * Läuft ab (x,y) in Richtung d mit "turns" Knicken. Legt an jedem Knick einen passenden Spiegel fest.
   * Liefert das Endfeld (noch leer) und die Richtung dort, oder null.
   */
  walk(x: number, y: number, d: number, turns: number): { x: number; y: number; d: number } | null {
    const way: { x: number; y: number; d: number }[] = [];
    for (let s = 0; s <= turns; s++) {
      const opts: number[] = [];
      for (let len = 1; len <= 6; len++) {
        const cx = x + DX[d] * len, cy = y + DY[d] * len;
        if (!this.free(cx, cy)) break;
        if (!this.virgin(cx, cy)) continue;
        if (s < turns) { // nach dem Knick muss noch Platz sein
          const sides = [(d + 1) % 4, (d + 3) % 4].filter((e) => this.free(cx + DX[e], cy + DY[e]));
          if (!sides.length) continue;
        }
        opts.push(len);
      }
      if (!opts.length) return null;
      const len = opts.length > 1 && opts[0] === 1 && this.r.next() < 0.75 ? this.r.pick(opts.slice(1)) : this.r.pick(opts);
      for (let i = 1; i < len; i++) { const cx = x + DX[d] * i, cy = y + DY[d] * i; way.push({ x: cx, y: cy, d }); this.beam.add(cy * this.cols + cx); }
      x += DX[d] * len; y += DY[d] * len; this.beam.add(y * this.cols + x);
      if (s < turns) {
        const sides = [(d + 1) % 4, (d + 3) % 4].filter((e) => this.free(x + DX[e], y + DY[e]));
        const nd = this.r.pick(sides), o = reflect(d, 0) === nd ? 0 : 1;
        this.put({ t: 'mirror', x, y, o }); this.solution.push({ x, y, o }); d = nd;
      }
    }
    this.straight.push(way);
    return { x, y, d };
  }
  torch(color = WHITE) {
    for (let i = 0; i < 40; i++) {
      const d = this.r.int(0, 3);
      const x = d === 0 ? 0 : d === 2 ? this.cols - 1 : this.r.int(0, this.cols - 1);
      const y = d === 1 ? 0 : d === 3 ? this.rows - 1 : this.r.int(0, this.rows - 1);
      if (this.virgin(x, y) && this.free(x + DX[d], y + DY[d])) return this.put({ t: 'torch', x, y, d, color });
    }
    return null;
  }
  target(p: { x: number; y: number }, color: number, look: TargetKind) { this.put({ t: 'target', x: p.x, y: p.y, color, look }); }
  /** Ein freies, nur gerade durchleuchtetes Feld auf Weg w. */
  spotOn(w: number) {
    const c = this.straight[w]?.filter((p) => this.free(p.x, p.y)) ?? [];
    return c.length ? c[this.r.int(0, c.length - 1)] : null;
  }
  /** Teiler auf Weg w: Strahl geht weiter UND zweigt ab. */
  split(w: number, turns: number): { x: number; y: number; d: number } | null {
    for (const p of this.r.shuffle(this.straight[w] ?? [])) {
      if (!this.free(p.x, p.y)) continue;
      const sides = [(p.d + 1) % 4, (p.d + 3) % 4].filter((e) => this.virgin(p.x + DX[e], p.y + DY[e]));
      if (!sides.length) continue;
      const nd = this.r.pick(sides), o = reflect(p.d, 0) === nd ? 0 : 1;
      this.put({ t: 'splitter', x: p.x, y: p.y, o }); this.solution.push({ x: p.x, y: p.y, o });
      return this.walk(p.x, p.y, nd, turns);
    }
    return null;
  }
}

type Kind = 'plain' | 'split' | 'filter' | 'mix' | 'prism' | 'splitfilter' | 'mixsplit' | 'filter2';
interface Plan { cols: number; rows: number; turns: number; kind: Kind; tray?: number; walls?: number; gems?: number; decoy?: number; flips?: number }

export function plan(level: LevelInfo): Plan {
  const n = level.n;
  if (level.tier === 1) {
    if (n <= 4) return { cols: 5, rows: n < 3 ? 3 : 4, turns: 1, kind: 'plain' };
    if (n <= 10) return { cols: 6, rows: 4, turns: 2, kind: 'plain', walls: n > 7 ? 2 : 0 };
    return { cols: n > 14 ? 7 : 6, rows: n > 14 ? 5 : 4, turns: 3, kind: 'plain', walls: n > 13 ? 3 : 1, gems: n > 16 ? 1 : 0 };
  }
  if (level.tier === 2) {
    if (n <= 4) return { cols: 6, rows: 4, turns: n < 3 ? 1 : 2, tray: 1, flips: n < 3 ? 0 : 1, kind: 'plain' };
    if (n <= 10) return { cols: 7, rows: 5, turns: n < 8 ? 3 : 4, tray: 2, flips: 1, kind: 'plain', gems: n > 7 ? 1 : 0, walls: 2 };
    if (n <= 16) return { cols: 8, rows: 5, turns: 4, tray: 2, flips: 2, kind: 'plain', gems: 2, walls: 5 };
    return { cols: 8, rows: 6, turns: n < 20 ? 5 : 6, tray: 3, flips: 2, kind: 'plain', gems: n < 20 ? 2 : 3, walls: 6, decoy: 1 };
  }
  const big = { cols: 8, rows: 6 };
  if (n <= 4) return { ...big, turns: n < 3 ? 1 : 2, kind: 'split', walls: n, flips: 4, tray: n === 4 ? 1 : 0 };
  if (n <= 8) return { ...big, turns: n < 7 ? 2 : 3, kind: n < 7 ? 'filter' : 'filter2', walls: 4, flips: 3, tray: n % 2 ? 0 : 1 };
  if (n <= 12) return { ...big, turns: n < 11 ? 1 : 2, kind: 'mix', walls: 3, flips: 4, tray: n % 2 ? 0 : 1, gems: n > 10 ? 1 : 0 };
  if (n <= 16) return { ...big, turns: n < 15 ? 0 : 1, kind: 'prism', walls: 4, flips: 4, tray: n % 2 ? 0 : 1 };
  return { ...big, turns: 2, kind: (['splitfilter', 'mixsplit', 'splitfilter', 'mixsplit'] as Kind[])[n - 17], walls: 4, flips: 4, tray: n > 18 ? 2 : 1, gems: 1 };
}

const LOOKS: TargetKind[] = ['solar', 'owl', 'crystal', 'plant', 'moon', 'fish'];
const cache = new Map<string, LightLevel>();

export function build(level: LevelInfo): LightLevel {
  const hit = cache.get(level.id); if (hit) return hit;
  const r = rng(level.id), P = plan(level);
  for (let attempt = 0; attempt < 4000; attempt++) {
    // Wenn es auf Anhieb eng wird, mit weniger Knicken versuchen
    const L = tryBuild(level, P, r, Math.max(0, P.turns - Math.floor(attempt / 800)));
    if (L) { cache.set(level.id, L); return L; }
  }
  throw new Error(`Kein Licht-Level für ${level.id}`);
}

function tryBuild(level: LevelInfo, P: Plan, r: Rng, turns: number): LightLevel | null {
  const b = new Builder(P.cols, P.rows, r);
  const look = (i: number) => LOOKS[(level.n + level.tier + i) % LOOKS.length];
  const start = (color = WHITE) => { const t = b.torch(color); return t && b.walk(t.x, t.y, t.d!, turns); };
  const prim = r.shuffle([1, 2, 4]);
  /** Filter auf den Weg w setzen; das Ziel braucht dann diese Farbe. */
  const filter = (w: number, color: number) => { const p = b.spotOn(w); if (!p) return false; b.put({ t: 'filter', x: p.x, y: p.y, color }); return true; };

  if (P.kind === 'plain') {
    const end = start(); if (!end) return null; b.target(end, 0, look(0));
  } else if (P.kind === 'split' || P.kind === 'splitfilter') {
    const a = start(); if (!a) return null; b.target(a, P.kind === 'split' ? 0 : prim[0], look(0));
    const c = b.split(0, turns); if (!c) return null; b.target(c, P.kind === 'split' ? 0 : prim[1], look(1));
    if (P.kind === 'splitfilter') {
      // Filter nur hinter dem Teiler
      const sp = b.items.find((i) => i.t === 'splitter')!, w = b.straight[0];
      const at = w.findIndex((p) => p.x === sp.x && p.y === sp.y);
      b.straight[0] = w.slice(at + 1);
      // hinter einem früheren Spiegel liegende Felder sind ebenfalls sicher – Probe unten
      if (!filter(1, prim[1]) || !filter(0, prim[0])) return null;
    }
  } else if (P.kind === 'filter' || P.kind === 'filter2') {
    const a = start(); if (!a) return null; b.target(a, prim[0], look(0));
    if (!filter(0, prim[0])) return null;
    if (P.kind === 'filter2') { const c = start(); if (!c) return null; b.target(c, prim[1], look(1)); if (!filter(1, prim[1])) return null; }
  } else if (P.kind === 'mix' || P.kind === 'mixsplit') {
    const a = start(prim[0]); if (!a) return null;
    // Zweiter Strahl wird rückwärts vom selben Ziel aus gelegt
    const dirs = r.shuffle([0, 1, 2, 3]).filter((d) => d !== (a.d + 2) % 4);
    b.target(a, prim[0] | prim[1], look(0));
    const back = b.walk(a.x, a.y, dirs[0], turns); if (!back || !b.virgin(back.x, back.y) && !b.free(back.x, back.y)) return null;
    b.put({ t: 'torch', x: back.x, y: back.y, d: (back.d + 2) % 4, color: prim[1] });
    if (P.kind === 'mixsplit') { const c = b.split(0, 1); if (!c) return null; b.target(c, prim[0], look(1)); }
  } else {
    const t = b.torch(); if (!t) return null;
    const p = b.walk(t.x, t.y, t.d!, turns > 0 ? 1 : 0); if (!p) return null;
    b.put({ t: 'prism', x: p.x, y: p.y });
    const outs: [number, number][] = [[(p.d + 3) % 4, 1], [p.d, 2], [(p.d + 1) % 4, 4]];
    let i = 0;
    for (const [d, color] of outs) { const e = b.walk(p.x, p.y, d, level.n < 15 ? 1 : i === 1 ? 1 : 2); if (!e) return null; b.target(e, color, look(i++)); }
  }
  for (let i = 0; i < (P.gems ?? 0); i++) {
    const p = b.spotOn(r.int(0, b.straight.length - 1)); if (!p) return null;
    b.put({ t: 'gem', x: p.x, y: p.y });
  }
  for (let i = 0, k = 0; i < (P.walls ?? 0) && k < 60; k++) {
    const x = r.int(0, P.cols - 1), y = r.int(0, P.rows - 1);
    if (b.virgin(x, y)) { b.put({ t: 'wall', x, y }); i++; }
  }

  const mirrors = b.solution.filter((s) => b.items.find((i) => i.x === s.x && i.y === s.y)!.t === 'mirror');
  const tray = Math.min(P.tray ?? 0, mirrors.length);
  if ((P.tray ?? 0) > 0 && !tray) return null;
  if (level.tier === 1 && mirrors.length < P.turns && turns === P.turns) return null;
  const solved: LightLevel = { cols: P.cols, rows: P.rows, items: b.items, solution: b.solution, tray: 0, placed: [] };
  // Prüfen: die Lösung trifft alles
  const orient = (list: Spot[]) => (x: number, y: number) => list.find((s) => s.x === x && s.y === y)?.o ?? null;
  const tr = trace(P.cols, P.rows, b.items, orient(b.solution));
  if (!solvedBy(solved, tr)) return null;
  if (b.solution.some((s) => !tr.hit.has(s.y * P.cols + s.x))) return null;

  // Startzustand: Spiegel entnehmen und verdrehen
  const socketed = r.shuffle(mirrors).slice(0, tray);
  const items = b.items.map((it) => (socketed.some((s) => s.x === it.x && s.y === it.y) ? { ...it, t: 'socket' as ItemType, o: undefined } : { ...it }));
  for (let i = 0, k = 0; i < (P.decoy ?? 0) && k < 80; k++) {
    const x = r.int(0, P.cols - 1), y = r.int(0, P.rows - 1);
    if (b.virgin(x, y)) { const it: Item = { t: 'socket', x, y }; b.put(it); items.push(it); i++; }
  }
  const turnable = r.shuffle(items.filter((i) => i.t === 'mirror' || i.t === 'splitter'));
  const flips = P.flips ?? 99;
  turnable.forEach((it, i) => { if (i < flips) it.o = it.o! ^ 1; });
  const L: LightLevel = { cols: P.cols, rows: P.rows, items, solution: b.solution, tray, placed: [] };
  const start0 = trace(P.cols, P.rows, items, (x, y) => items.find((i) => i.x === x && i.y === y && (i.t === 'mirror' || i.t === 'splitter'))?.o ?? null);
  return solvedBy(L, start0) ? null : L;
}
