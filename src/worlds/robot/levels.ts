import type { LevelInfo } from '../../core/types';
import { rng, type Rng } from '../../core/util';
import { Board, DIRS, Dir, Op, Token, emptyBoard, neighbor, simulate, solve, startState } from './logic';

export type Feature = 'direct' | 'seq' | 'walls' | 'collect' | 'key' | 'gate' | 'crate' | 'belt' | 'loop' | 'jump' | 'grab';
export interface Level {
  board: Board; feature: Feature; direct: boolean; loops: boolean; jump: boolean; grab: boolean;
  /** Höchstzahl der Karten */ slots: number;
  solution: Token[];
}
const MOVES: Op[] = ['U', 'D', 'L', 'R'];
const JUMPS: Op[] = ['JU', 'JD', 'JL', 'JR'];
export const opsFor = (l: { jump: boolean; grab: boolean }): Op[] => [...MOVES, ...(l.jump ? JUMPS : []), ...(l.grab ? (['G'] as Op[]) : [])];

function mk(board: Board, feature: Feature, solution: Token[], extra: Partial<Level> = {}): Level {
  return { board, feature, solution, direct: false, loops: false, jump: false, grab: false, slots: 22, ...extra };
}
const cellsOf = (b: Board) => [...Array(b.w * b.h).keys()];
function scatter(b: Board, r: Rng, density: number, keep: number[]) {
  for (const c of cellsOf(b)) if (!keep.includes(c) && r.next() < density) b.walls.add(c);
}

/* ---------- Stufe 1: ein bis vier Schritte ---------- */
const T1: [w: number, h: number, len: number, dens: number, turns: number][] = [
  [3, 1, 1, 0, 1], [4, 1, 2, 0, 1], [3, 3, 1, 0, 1], [3, 3, 2, 0, 2], [4, 3, 3, 0, 2], [4, 3, 3, 0.25, 2],
  [3, 2, 1, 0, 1], [4, 2, 2, 0, 1], [3, 3, 2, 0, 2], [4, 3, 3, 0.1, 2], [4, 3, 3, 0.25, 2], [5, 3, 3, 0.2, 2], [4, 4, 4, 0.2, 2], [5, 3, 4, 0.25, 2], [5, 4, 4, 0.3, 2], [5, 4, 4, 0.35, 3],
];
function tier1(n: number, r: Rng): Level {
  const [w, h, len, dens, turns] = T1[n - 1], direct = n <= 6;
  for (let i = 0; ; i++) {
    const b = emptyBoard(w, h);
    b.start = n <= 2 ? 0 : r.int(0, w * h - 1);
    const goal = n <= 2 ? len : r.int(0, w * h - 1);
    if (goal === b.start) continue;
    scatter(b, r, dens, [b.start, goal]); b.items = [goal];
    const s = solve(b, startState(b), MOVES);
    if (!s || s.length !== len) continue;
    if (i < 300 && new Set(s).size !== Math.min(turns, len)) continue;
    return mk(b, direct ? 'direct' : 'seq', s, { direct, slots: direct ? 0 : Math.min(8, len + 3) });
  }
}

/* ---------- Stufe 2: Wege, Sammeln, Schlüssel, Schalter, Kisten, Förderband ---------- */
const T2: { f: Feature; items: number; min: number; max: number }[] = [
  ...[5, 6, 7].map((m) => ({ f: 'walls' as Feature, items: 1, min: m, max: m + 2 })),
  ...[[2, 5], [2, 7], [3, 7], [3, 9]].map(([items, min]) => ({ f: 'collect' as Feature, items, min, max: min + 3 })),
  ...[[1, 6], [1, 7], [2, 8], [2, 9]].map(([items, min]) => ({ f: 'key' as Feature, items, min, max: min + 4 })),
  ...[[1, 6], [2, 8], [2, 9]].map(([items, min]) => ({ f: 'gate' as Feature, items, min, max: min + 4 })),
  ...[[1, 5], [1, 7], [2, 7], [2, 9]].map(([items, min]) => ({ f: 'crate' as Feature, items, min, max: min + 5 })),
  ...[[1, 4], [2, 5]].map(([items, min]) => ({ f: 'belt' as Feature, items, min, max: min + 6 })),
  { f: 'key', items: 2, min: 9, max: 14 }, { f: 'crate', items: 2, min: 9, max: 15 },
];
function tier2(n: number, r: Rng): Level {
  const c = T2[n - 1], mixBelt = n === 21, mixGate = n === 22;
  for (let i = 0; i < 6000; i++) {
    const w = n < 4 ? 6 : 7, h = n < 6 ? 4 : 5, b = emptyBoard(w, h);
    const relax = Math.floor(i / 800), at = (x: number, y: number) => x + y * w;
    const left: number[] = [], right: number[] = [];
    const barrier = c.f === 'key' || c.f === 'gate' || c.f === 'crate';
    const bx = barrier ? r.int(2, w - 3) : -1;
    for (const q of cellsOf(b)) { const x = q % w; if (x < bx) left.push(q); else if (x > bx) right.push(q); }
    const all = barrier ? left : cellsOf(b);
    b.start = r.pick(all);
    const used = [b.start];
    const place = (from: number[]) => { for (let k = 0; k < 40; k++) { const q = r.pick(from); if (!used.includes(q)) { used.push(q); return q; } } return -1; };
    let gap = -1;
    if (barrier) {
      const gy = c.f === 'crate' ? r.int(1, h - 2) : r.int(0, h - 1); gap = at(bx, gy);
      for (let y = 0; y < h; y++) if (y !== gy) b.walls.add(at(bx, y));
      used.push(gap);
      if (c.f === 'key') { const id = r.int(0, 2); b.doors.set(gap, id); b.keys.set(place(left), id); }
      if (c.f === 'gate') { const id = r.int(0, 2); b.gates.set(gap, id); b.buttons.set(place(left), id); }
      if (c.f === 'crate') { b.crates.push(gap); used.push(gap + 1); if (mixGate) { const s = place(right); b.gates.set(s, 1); b.buttons.set(place(left), 1); } }
    }
    for (let k = 0; k < c.items; k++) b.items.push(place(barrier && k === 0 ? right : cellsOf(b).filter((q) => !b.walls.has(q))));
    if (c.f === 'belt' || mixBelt) {
      const d = r.pick(DIRS); let q = place(cellsOf(b).filter((q) => !b.walls.has(q)));
      const len = r.int(2, 4);
      for (let k = 0; k < len && q >= 0 && !b.walls.has(q) && q !== b.start && !b.doors.has(q) && !b.keys.has(q); k++) { b.belts.set(q, d); used.push(q); q = neighbor(b, q, d); }
      if (b.belts.size < 2) continue;
    }
    if (b.items.includes(-1) || b.keys.has(-1) || b.buttons.has(-1) || b.gates.has(-1)) continue;
    scatter(b, r, c.f === 'walls' || c.f === 'collect' ? 0.28 : 0.14, c.f === 'crate' ? [...used, gap - 1] : used);
    const s = solve(b, startState(b), MOVES, 18);
    if (!s || s.length < c.min - relax || s.length > c.max + relax) continue;
    if ((c.f === 'belt' || mixBelt) && !simulate(b, s)?.belt) continue;
    return mk(b, c.f, s);
  }
  throw new Error(`Kein Roboter-Level 2-${n}`);
}

/* ---------- Stufe 3: Wiederholen, Springen, Tragen ---------- */
/** Vorlagen: a/b sind zwei senkrecht zueinander stehende Richtungen, j vor a/b = Sprung. */
const T3: string[] = [
  'L3 a', 'L3 a E b', 'L3 a E b b', 'b b L3 a',
  'L2 a b', 'L3 a b', 'L2 a a b', 'L3 a b E a', 'b L2 a a b',
  'a L3 b E a', 'L2 a b E a a', 'L3 a E L3 b',
  '?jump1', '?jump2', 'L2 ja b',
  '?grab1', '?grab2', '?grab3',
  'L3 a b E G', 'G L3 a E b G', 'L2 ja b E a', 'G L2 a ja b E G',
];
function fromTemplate(tpl: string, r: Rng, n: number): Level {
  const tokens = tpl.split(' ');
  const hasG = tokens.includes('G'), hasJ = tokens.some((t) => t[0] === 'j'), tight = n <= 4;
  // zwei Greif-Karten nötig: aufheben und ablegen
  const full = hasG && tokens.filter((t) => t === 'G').length === 1 ? ['G', ...tokens] : tokens;
  for (let i = 0; i < 4000; i++) {
    const w = 7, h = 5, b = emptyBoard(w, h);
    const horizontal = r.next() < 0.7;
    const a: Dir = horizontal ? r.pick(['R', 'L']) : r.pick(['U', 'D']), bb: Dir = horizontal ? r.pick(['U', 'D']) : r.pick(['R', 'L']);
    const prog = full.map((t) => (t === 'a' ? a : t === 'b' ? bb : t === 'ja' ? `J${a}` : t)) as Token[];
    b.start = r.int(0, w * h - 1);
    let p = b.start, ok = true; const path = [p], pits: number[] = [], grabs: number[] = [];
    for (const t of expandLoose(prog)) {
      if (t === 'G') { grabs.push(p); continue; }
      const jump = t.length === 2, d = (jump ? t[1] : t) as Dir;
      const mid = neighbor(b, p, d), q = neighbor(b, p, d, jump ? 2 : 1);
      if (q < 0 || path.includes(q) || (jump && (path.includes(mid) || pits.includes(mid))) || pits.includes(q)) { ok = false; break; }
      if (jump) pits.push(mid);
      p = q; path.push(p);
    }
    if (!ok) continue;
    pits.forEach((q) => b.pits.add(q));
    if (hasG) { b.cargo = grabs[0]; b.target = grabs[grabs.length - 1]; if (b.cargo === b.target) continue; }
    else b.items = [p];
    const dens = i < 2000 ? 0.5 : 1;
    for (const c of cellsOf(b)) if (!path.includes(c) && !pits.includes(c) && r.next() < dens) b.walls.add(c);
    const res = simulate(b, prog);
    if (!res?.won) continue;
    const count = prog.filter((t) => t !== 'E').length, slots = Math.min(tight ? count : count + 1, expandLoose(prog).length - 1);
    const lv = { jump: hasJ, grab: hasG };
    const short = solve(b, startState(b), opsFor(lv), slots);
    if (short) continue; // ohne Wiederholen darf es nicht in die Karten passen
    return mk(b, hasG ? 'grab' : hasJ ? 'jump' : 'loop', prog, { loops: true, slots, ...lv });
  }
  throw new Error(`Kein Roboter-Level 3-${n}`);
}
function expandLoose(prog: Token[]): Op[] {
  const out: Op[] = [];
  for (let i = 0; i < prog.length; i++) {
    const t = prog[i];
    if (t === 'L2' || t === 'L3') { let e = prog.indexOf('E', i); if (e < 0) e = prog.length; for (let k = 0; k < (t === 'L2' ? 2 : 3); k++) out.push(...(prog.slice(i + 1, e) as Op[])); i = e; }
    else if (t !== 'E') out.push(t);
  }
  return out;
}
/** Springen und Tragen ohne Wiederholen: Graben quer durch die Werkstatt bzw. Paket zum Ziel. */
function special(kind: string, k: number, r: Rng): Level {
  const jump = kind === 'jump', grab = !jump;
  for (let i = 0; i < 6000; i++) {
    const w = 7, h = 5, b = emptyBoard(w, h), used: number[] = [];
    const place = (from: number[]) => { for (let t = 0; t < 40; t++) { const q = r.pick(from); if (!used.includes(q)) { used.push(q); return q; } } return -1; };
    let left = cellsOf(b), right = cellsOf(b);
    if (jump) {
      const bx = r.int(2, 4);
      for (let y = 0; y < h; y++) b.pits.add(bx + y * w);
      left = left.filter((q) => q % w < bx); right = right.filter((q) => q % w > bx); used.push(...b.pits);
    }
    b.start = place(left);
    if (jump) { b.items.push(place(right)); if (k === 2) b.items.push(place(left)); }
    else { b.cargo = place(left); b.target = place(right); if (k >= 2) b.items.push(place(right)); if (k === 3) { b.items.push(place(left)); } }
    scatter(b, r, 0.2, used);
    const lv = { jump, grab };
    const s = solve(b, startState(b), opsFor(lv), 18);
    const min = (jump ? 4 + k : 5 + k * 2) - Math.floor(i / 1000);
    if (!s || s.length < min || s.length > min + 7) continue;
    return mk(b, jump ? 'jump' : 'grab', s, lv);
  }
  throw new Error(`Kein Roboter-Level ${kind}${k}`);
}

const cache = new Map<string, Level>();
export function build(l: LevelInfo): Level {
  let v = cache.get(l.id);
  if (!v) {
    const r = rng(l.id);
    if (l.tier === 1) v = tier1(l.n, r);
    else if (l.tier === 2) v = tier2(l.n, r);
    else { const t = T3[l.n - 1]; v = t[0] === '?' ? special(t.slice(1, -1), +t.slice(-1), r) : fromTemplate(t, r, l.n); }
    cache.set(l.id, v);
  }
  return v;
}
