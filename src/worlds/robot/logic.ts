/** Reine Spielregeln des Werkstatt-Roboters: Schritt, Schleifen, Suche. Ohne Zeichnen. */
export type Dir = 'U' | 'D' | 'L' | 'R';
export type Op = Dir | 'JU' | 'JD' | 'JL' | 'JR' | 'G';
export type Token = Op | 'L2' | 'L3' | 'E';
export const DIRS: Dir[] = ['U', 'D', 'L', 'R'];
export const VEC: Record<Dir, [number, number]> = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };

export interface Board {
  w: number; h: number; start: number;
  walls: Set<number>; pits: Set<number>;
  belts: Map<number, Dir>;
  /** Feld -> Zeichen/Farbe 0..2 */
  keys: Map<number, number>; doors: Map<number, number>;
  buttons: Map<number, number>; gates: Map<number, number>;
  items: number[];
  crates: number[];
  cargo: number; target: number;
}
export interface State { p: number; got: number; keys: number; open: number; crates: number[]; carry: boolean; cargo: number }

export const emptyBoard = (w: number, h: number): Board => ({ w, h, start: 0, walls: new Set(), pits: new Set(), belts: new Map(), keys: new Map(), doors: new Map(), buttons: new Map(), gates: new Map(), items: [], crates: [], cargo: -1, target: -1 });
export const startState = (b: Board): State => ({ p: b.start, got: 0, keys: 0, open: 0, crates: b.crates.slice(), carry: false, cargo: b.cargo });
export const solved = (b: Board, s: State) => s.got === (1 << b.items.length) - 1 && (b.target < 0 || (!s.carry && s.cargo === b.target));

export function neighbor(b: Board, p: number, d: Dir, n = 1): number {
  const x = (p % b.w) + VEC[d][0] * n, y = Math.floor(p / b.w) + VEC[d][1] * n;
  return x < 0 || y < 0 || x >= b.w || y >= b.h ? -1 : x + y * b.w;
}
/** Kann der Roboter auf das Feld? (Kisten werden gesondert behandelt.) */
function free(b: Board, s: State, q: number): boolean {
  if (q < 0 || b.walls.has(q) || b.pits.has(q)) return false;
  const door = b.doors.get(q); if (door !== undefined && !(s.keys & (1 << door))) return false;
  const gate = b.gates.get(q); if (gate !== undefined && !(s.open & (1 << gate))) return false;
  return true;
}
function enter(b: Board, s: State, q: number) {
  s.p = q;
  const i = b.items.indexOf(q); if (i >= 0) s.got |= 1 << i;
  const k = b.keys.get(q); if (k !== undefined) s.keys |= 1 << k;
  const u = b.buttons.get(q); if (u !== undefined) s.open |= 1 << u;
}
/** Ein Schritt. null = angestoßen. path = alle betretenen Felder (für die Animation). */
export function step(b: Board, from: State, op: Op): { s: State; path: number[]; belt: boolean } | null {
  const s: State = { ...from, crates: from.crates };
  if (op === 'G') {
    if (s.carry) { s.carry = false; s.cargo = s.p; }
    else if (s.cargo === s.p && s.cargo !== b.target) s.carry = true;
    return { s, path: [s.p], belt: false };
  }
  const jump = op.length === 2, d = (jump ? op[1] : op) as Dir;
  const q = neighbor(b, s.p, d, jump ? 2 : 1);
  if (jump) {
    const mid = neighbor(b, s.p, d);
    if (q < 0 || b.walls.has(mid) || (b.doors.has(mid) && !(s.keys & (1 << b.doors.get(mid)!))) || !free(b, s, q) || s.crates.includes(q)) return null;
  } else {
    if (!free(b, s, q)) return null;
    if (s.crates.includes(q)) {
      const beyond = neighbor(b, q, d);
      if (!free(b, s, beyond) || s.crates.includes(beyond)) return null;
      s.crates = s.crates.map((c) => (c === q ? beyond : c));
    }
  }
  const path = [q]; enter(b, s, q);
  let belt = false;
  for (let n = 0; n < 8; n++) {
    const bd = b.belts.get(s.p); if (!bd) break;
    const nx = neighbor(b, s.p, bd);
    if (!free(b, s, nx) || s.crates.includes(nx)) break;
    belt = true; path.push(nx); enter(b, s, nx);
  }
  return { s, path, belt };
}

/** Ende einer Klammer: ihr 'E', sonst die nächste Klammer bzw. das Programmende (keine Verschachtelung). */
export function loopEnd(prog: Token[], i: number): number {
  let e = i + 1; while (e < prog.length && prog[e] !== 'E' && prog[e] !== 'L2' && prog[e] !== 'L3') e++;
  return e;
}
export interface Expanded { op: Op; at: number; loop: number }
/** Programm mit Wiederhol-Klammern ausrollen. Eine offene Klammer zählt bis zum Ende. */
export function expand(prog: Token[]): Expanded[] {
  const out: Expanded[] = [];
  for (let i = 0; i < prog.length; i++) {
    const t = prog[i];
    if (t === 'L2' || t === 'L3') {
      const e = loopEnd(prog, i);
      for (let r = 0; r < (t === 'L2' ? 2 : 3); r++) for (let j = i + 1; j < e; j++) out.push({ op: prog[j] as Op, at: j, loop: i });
      i = prog[e] === 'E' ? e : e - 1;
    } else if (t !== 'E') out.push({ op: t, at: i, loop: -1 });
  }
  return out;
}
/** Führt das Programm trocken aus. null = stößt an. */
export function simulate(b: Board, prog: Token[]): { s: State; won: boolean; belt: boolean } | null {
  let s = startState(b), belt = false;
  for (const e of expand(prog)) {
    const r = step(b, s, e.op); if (!r) return null;
    s = r.s; belt ||= r.belt;
    if (solved(b, s)) return { s, won: true, belt };
  }
  return { s, won: false, belt };
}
const key = (s: State) => `${s.p},${s.got},${s.keys},${s.open},${s.carry ? 1 : 0},${s.cargo},${s.crates.join('.')}`;
/** Kürzeste Lösung ab einem Zustand (Breitensuche). */
export function solve(b: Board, from: State, ops: Op[], max = 40): Op[] | null {
  if (solved(b, from)) return [];
  const seen = new Set([key(from)]);
  let front: { s: State; way: Op[] }[] = [{ s: from, way: [] }];
  for (let depth = 0; depth < max && front.length; depth++) {
    const next: typeof front = [];
    for (const n of front) for (const op of ops) {
      const r = step(b, n.s, op); if (!r) continue;
      const k = key(r.s); if (seen.has(k)) continue; seen.add(k);
      const way = [...n.way, op];
      if (solved(b, r.s)) return way;
      next.push({ s: r.s, way });
    }
    front = next;
    if (seen.size > 40000) break;
  }
  return null;
}
