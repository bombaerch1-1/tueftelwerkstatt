import type { LevelInfo } from '../../core/types';
import { rng, type Rng } from '../../core/util';

/** Anschlüsse als Bitmaske: N=1, O=2, S=4, W=8. Richtung d = 0..3 (N,O,S,W). */
export const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
export const rot = (m: number, k = 1) => { for (let i = 0; i < (k & 3); i++) m = ((m << 1) | (m >> 3)) & 15; return m; };
export const bits = (m: number) => [0, 1, 2, 3].filter((d) => m & (1 << d));

export type Liquid = 0 | 1; // 0 Wasser, 1 Saft
export type TargetKind = 'flower' | 'tub' | 'fountain' | 'fish' | 'wheel' | 'can' | 'glass' | 'cat';
export interface Cell { mask: number; sol: number; need: boolean; valve: boolean; open: boolean; solOpen: boolean }
export interface Port { row: number; liquid: Liquid }
export interface Target extends Port { kind: TargetKind }
export interface Board { cols: number; rows: number; cells: (Cell | null)[]; sources: Port[]; targets: Target[] }

interface Spec { cols: number; rows: number; targets: number; minLen: number; wrong: number; decoys: number; cross: boolean; valves: number; cat: boolean; liquids: 1 | 2; easy: boolean; tees: boolean }

export function spec(l: LevelInfo): Spec {
  const n = l.n, s: Spec = { cols: 2, rows: 2, targets: 1, minLen: 2, wrong: 1, decoys: 0, cross: false, valves: 0, cat: false, liquids: 1, easy: false, tees: false };
  if (l.tier === 1) {
    if (n <= 4) Object.assign(s, { minLen: n <= 2 ? 2 : 3, easy: true });
    else if (n <= 9) Object.assign(s, { cols: 3, minLen: 3, wrong: n <= 6 ? 1 : 2, easy: n <= 7 });
    else Object.assign(s, { cols: 3, rows: 3, minLen: n <= 13 ? 4 : 5, wrong: n <= 13 ? 2 : 3, easy: n <= 11 });
  } else if (l.tier === 2) {
    const sizes = n <= 3 ? [3, 3] : n <= 9 ? [4, 3] : n <= 15 ? [4, 4] : [5, 4];
    Object.assign(s, { cols: sizes[0], rows: sizes[1], minLen: sizes[0] + 2, wrong: 99, decoys: n <= 6 ? 0.2 : 0.5 });
    if (n >= 4) Object.assign(s, { targets: 2, tees: true, minLen: sizes[0] });
  } else {
    Object.assign(s, { cols: n <= 3 ? 5 : n <= 11 ? 5 : 6, rows: 4, minLen: 5, wrong: 99, decoys: 1, tees: true, targets: 3 });
    if (n <= 3) s.cross = true;
    else if (n <= 7) Object.assign(s, { targets: 2, valves: n <= 5 ? 1 : 2 });
    else if (n <= 11) Object.assign(s, { targets: 2, valves: n <= 9 ? 0 : 1, cat: true });
    else if (n <= 16) Object.assign(s, { targets: n <= 13 ? 2 : 3, liquids: 2, tees: n > 13 });
    else Object.assign(s, n % 2 ? { liquids: 2, valves: 2, targets: 3 } : { valves: 1, cat: true, cross: true, targets: 2 });
  }
  return s;
}

/** Zufälliger einfacher Weg von `start` bis eine Zelle `goal` erfüllt, ohne `block`. */
function walk(R: Rng, cols: number, rows: number, start: number, goal: (i: number) => boolean, block: (i: number) => boolean): number[] | null {
  if (block(start) && !goal(start)) return null;
  const seen = new Set([start]), path = [start];
  let budget = 400;
  const go = (i: number): boolean => {
    if (goal(i)) return true;
    for (const d of R.shuffle([0, 1, 2, 3])) {
      const x = (i % cols) + DX[d], y = Math.floor(i / cols) + DY[d], j = y * cols + x;
      if (x < 0 || y < 0 || x >= cols || y >= rows || seen.has(j) || (block(j) && !goal(j)) || --budget < 0) continue;
      seen.add(j); path.push(j);
      if (go(j)) return true;
      path.pop();
    }
    return false;
  };
  return go(start) ? path : null;
}

const KINDS: TargetKind[] = ['flower', 'tub', 'fountain', 'can', 'fish', 'wheel'];

function attempt(R: Rng, l: LevelInfo, s: Spec): Board | null {
  const { cols, rows } = s, N = cols * rows;
  const mask = new Array<number>(N).fill(0), owner = new Array<number>(N).fill(-1), count = new Array<number>(N).fill(0);
  const link = (a: number, b: number) => {
    const d = b === a - cols ? 0 : b === a + 1 ? 1 : b === a + cols ? 2 : 3;
    mask[a] |= 1 << d; mask[b] |= 1 << (d ^ 2);
  };
  const allRows = R.shuffle([...Array(rows).keys()]);
  const nSrc = s.liquids, srcRows = nSrc === 2 ? R.shuffle(allRows.slice(0, 2)).sort() : [allRows[0]];
  const tgtRows = R.shuffle([...Array(rows).keys()]).slice(0, s.targets + (s.cat ? 1 : 0)).sort();
  const sources: Port[] = srcRows.map((row, i) => ({ row, liquid: i as Liquid }));
  const targets: Target[] = [];
  const kinds = R.shuffle(KINDS), first = (l.n - 1 + (l.tier - 1) * 2) % KINDS.length;
  const catAt = s.cat ? R.int(0, tgtRows.length - 1) : -1;
  // Bei zwei Saftsorten: Ziele von oben nach unten auf die Quellen verteilen (dann kreuzt sich nichts)
  const split = s.targets === 3 ? R.int(1, 2) : 1;
  let k = 0;
  tgtRows.forEach((row, i) => {
    const cat = i === catAt, liquid = (nSrc === 2 ? (k < split ? 0 : 1) : 0) as Liquid;
    targets.push({ row, liquid, kind: cat ? 'cat' : liquid === 1 ? 'glass' : k === 0 ? KINDS[first] : kinds.filter((x) => x !== KINDS[first])[k - 1] });
    if (!cat) k++;
  });
  const catCells: number[] = [];
  const order = [...targets].sort((a, b) => +(a.kind === 'cat') - +(b.kind === 'cat'));
  const started = new Set<number>();
  for (const t of order) {
    const L = t.liquid, src = sources[L].row * cols, end = t.row * cols + cols - 1;
    if (owner[end] >= 0 && owner[end] !== L) return null;
    let path: number[] | null;
    if (!started.has(L)) {
      path = walk(R, cols, rows, src, (i) => i === end, (i) => owner[i] >= 0 || (nSrc === 2 && i === sources[1 - L].row * cols));
      if (!path || path.length < Math.min(s.minLen, N)) return null;
      started.add(L); mask[src] |= 8;
    } else {
      path = walk(R, cols, rows, end, (i) => owner[i] === L, (i) => owner[i] >= 0 || (nSrc === 2 && i === sources[1 - L].row * cols));
      if (!path) return null;
    }
    mask[end] |= 2;
    for (let i = 1; i < path.length; i++) link(path[i - 1], path[i]);
    for (const i of path) { if (t.kind === 'cat' && owner[i] < 0) catCells.push(i); owner[i] = L; count[i]++; }
  }
  const deg = (m: number) => bits(m).length, straight = (i: number) => mask[i] === 5 || mask[i] === 10;
  if (s.cross && !mask.some((m) => m === 15)) return null;
  if (!s.cross && mask.some((m) => m === 15)) return null;
  if (!s.tees && mask.some((m) => deg(m) > 2)) return null;
  if (s.tees && !mask.some((m) => deg(m) === 3) && !s.cross) return null;
  const cells: (Cell | null)[] = mask.map((m) => (m ? { mask: m, sol: m, need: true, valve: false, open: true, solOpen: true } : null));
  // Ventile
  if (s.cat) {
    const c = R.shuffle(catCells.filter(straight))[0];
    if (c === undefined) return null;
    Object.assign(cells[c]!, { valve: true, solOpen: false, open: true });
  }
  if (s.valves) {
    const c = R.shuffle([...Array(N).keys()].filter((i) => straight(i) && !catCells.includes(i) && !cells[i]!.valve)).slice(0, s.valves);
    if (c.length < s.valves) return null;
    for (const i of c) Object.assign(cells[i]!, { valve: true, solOpen: true, open: false });
  }
  // Verdrehen
  const turnable = R.shuffle([...Array(N).keys()].filter((i) => cells[i] && !cells[i]!.valve && cells[i]!.sol !== 15));
  if (!turnable.length) return null;
  const wrong = Math.min(s.wrong, turnable.length);
  if (s.wrong < 99 && turnable.length < s.wrong) return null;
  turnable.forEach((i, j) => {
    const c = cells[i]!;
    if (j >= wrong) return;
    let turns = s.easy ? 3 : R.int(1, 3);
    if (rot(c.sol, turns) === c.sol) turns = 1;
    // bei Stufe 2/3 darf ein Teil zufällig schon richtig sein
    if (s.wrong === 99 && R.next() < 0.15) turns = 0;
    c.mask = rot(c.sol, turns);
  });
  // Ablenk-Rohre
  for (let i = 0; i < N; i++) if (!cells[i] && R.next() < s.decoys) {
    const m = rot(R.pick([5, 3, 3]), R.int(0, 3));
    cells[i] = { mask: m, sol: m, need: false, valve: false, open: true, solOpen: true };
  }
  return { cols, rows, cells, sources, targets };
}

export interface Flow {
  /** Abstand (in Kacheln) zur Quelle je Zelle, -1 = trocken */
  dist: number[]; from: number[]; liquid: number[];
  hit: boolean[]; mixed: boolean; solved: boolean; max: number;
}
export function flow(b: Board): Flow {
  const N = b.cells.length, { cols, rows } = b;
  const dist = new Array<number>(N).fill(-1), from = new Array<number>(N).fill(3), liquid = new Array<number>(N).fill(-1);
  let mixed = false, max = 0;
  const q: number[] = [];
  for (const s of b.sources) {
    const i = s.row * cols, c = b.cells[i];
    if (!c || !c.open || !(c.mask & 8)) continue;
    if (dist[i] >= 0) { mixed = true; continue; }
    dist[i] = 0; liquid[i] = s.liquid; q.push(i);
  }
  for (let h = 0; h < q.length; h++) {
    const i = q[h];
    for (const d of bits(b.cells[i]!.mask)) {
      const x = (i % cols) + DX[d], y = Math.floor(i / cols) + DY[d], j = y * cols + x;
      if (x < 0 || y < 0 || x >= cols || y >= rows) {
        if (d === 3 && x < 0 && b.sources.some((s) => s.row === y && s.liquid !== liquid[i])) mixed = true;
        continue;
      }
      const c = b.cells[j];
      if (!c || !c.open || !(c.mask & (1 << (d ^ 2)))) continue;
      if (dist[j] >= 0) { if (liquid[j] !== liquid[i]) mixed = true; continue; }
      dist[j] = dist[i] + 1; from[j] = d ^ 2; liquid[j] = liquid[i]; max = Math.max(max, dist[j]); q.push(j);
    }
  }
  const hit = b.targets.map((t) => { const i = t.row * cols + cols - 1; return dist[i] >= 0 && !!(b.cells[i]!.mask & 2); });
  const solved = !mixed && b.targets.every((t, k) => (t.kind === 'cat' ? !hit[k] : hit[k] && liquid[t.row * cols + cols - 1] === t.liquid));
  return { dist, from, liquid, hit, mixed, solved, max };
}

const cache = new Map<string, Board>();
export function makeBoard(l: LevelInfo): Board {
  let b = cache.get(l.id);
  if (!b) {
    const R = rng(l.id), s = spec(l);
    for (let k = 0; k < 20000 && !b; k++) {
      // Notnagel: nach vielen Fehlversuchen kürzere Wege erlauben
      const a = attempt(R, l, k > 6000 ? { ...s, minLen: 2 } : s);
      if (a && !flow(a).solved) b = a;
    }
    if (!b) throw new Error(`kein Brett für ${l.id}`);
    cache.set(l.id, b);
  }
  return { ...b, cells: b.cells.map((c) => (c ? { ...c } : null)) };
}
