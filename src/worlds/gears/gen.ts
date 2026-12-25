import type { LevelInfo, Pt } from '../../core/types';
import { dist, rng, type Rng } from '../../core/util';

export type Size = 0 | 1 | 2;
/** Teilkreis-Radien; Zähnezahl ist proportional (gleiche Zahngröße = passt ineinander). */
export const PR = [42, 63, 84], TEETH = [10, 15, 20], ADD = 7;
export const outer = (s: Size) => PR[s] + ADD;

export interface Peg extends Pt { fixed: Size | null }
export interface Target { peg: number; dir: 1 | -1 | 0; kind: number; mx: number; my: number }
export interface Board { pegs: Peg[]; motor: number; targets: Target[]; belts: [number, number][]; sol: (Size | null)[]; tray: Size[] }

export const meshes = (a: Pt, sa: Size, b: Pt, sb: Size) => Math.abs(dist(a, b) - PR[sa] - PR[sb]) < 6;
export const overlaps = (a: Pt, sa: Size, b: Pt, sb: Size) => dist(a, b) < PR[sa] + PR[sb] - 6;

export interface Spin { rate: number[]; phase: number[]; jam: boolean[] }
/** Drehzahl je Zapfen (rad/s, 0 = steht). phase = Winkel, abgeleitet vom Motorwinkel. */
export function spin(b: Board, gears: (Size | null)[], motorAngle: number): Spin {
  const n = b.pegs.length, rate = new Array<number>(n).fill(0), phase = new Array<number>(n).fill(0), jam = new Array<boolean>(n).fill(false);
  const seen = new Array<boolean>(n).fill(false), W0 = 1.3;
  if (gears[b.motor] === null) return { rate, phase, jam };
  seen[b.motor] = true; rate[b.motor] = W0; phase[b.motor] = motorAngle;
  const q = [b.motor]; let bad = false;
  for (let h = 0; h < q.length; h++) {
    const i = q[h], si = gears[i]!;
    const nb: { j: number; r: number; belt: boolean }[] = [];
    for (let j = 0; j < n; j++) if (j !== i && gears[j] !== null && meshes(b.pegs[i], si, b.pegs[j], gears[j]!)) nb.push({ j, r: -rate[i] * PR[si] / PR[gears[j]!], belt: false });
    for (const [a, c] of b.belts) { const j = a === i ? c : c === i ? a : -1; if (j >= 0 && gears[j] !== null) nb.push({ j, r: rate[i], belt: true }); }
    for (const { j, r, belt } of nb) {
      if (seen[j]) { if (Math.abs(rate[j] - r) > 1e-3) bad = true; continue; }
      seen[j] = true; rate[j] = r; q.push(j);
      if (belt) phase[j] = phase[i];
      else {
        const f = Math.atan2(b.pegs[j].y - b.pegs[i].y, b.pegs[j].x - b.pegs[i].x), ti = (Math.PI * 2) / TEETH[si], tj = (Math.PI * 2) / TEETH[gears[j]!];
        phase[j] = f + Math.PI - (0.5 - (f - phase[i]) / ti) * tj;
      }
    }
  }
  if (bad) for (const i of q) { jam[i] = true; rate[i] = 0; }
  return { rate, phase, jam };
}
export function driven(b: Board, s: Spin, t: Target) { const r = s.rate[t.peg]; return r !== 0 && (t.dir === 0 || Math.sign(r) === t.dir); }

interface Spec { inner: number; missing: number; sizes: Size[]; decoys: number; extra: number; arrow: boolean; branch: boolean; belt: boolean; loop: boolean; flat: boolean }
export function spec(l: LevelInfo): Spec {
  const n = l.n, s: Spec = { inner: 1, missing: 1, sizes: [1], decoys: 0, extra: 0, arrow: false, branch: false, belt: false, loop: false, flat: false };
  if (l.tier === 1) {
    if (n <= 6) Object.assign(s, { inner: n <= 3 ? 1 : 2, flat: n <= 2 });
    else if (n <= 12) Object.assign(s, { inner: n <= 9 ? 2 : 3, missing: 2 });
    else Object.assign(s, { inner: n <= 15 ? 3 : 4, missing: 3 });
  } else if (l.tier === 2) {
    Object.assign(s, { sizes: [0, 1, 2], inner: 2, missing: n <= 2 ? 1 : 2, decoys: n <= 4 ? 0 : 1 });
    if (n > 8) Object.assign(s, { inner: 3, extra: 2, decoys: 2 });
    if (n > 12) Object.assign(s, { missing: 3, inner: n > 17 ? 4 : 3 });
  } else {
    Object.assign(s, { sizes: [0, 1, 2], inner: 2, missing: 2, decoys: 1, extra: 1, arrow: true });
    if (n > 4 && n <= 8) Object.assign(s, { branch: true, missing: 2 });
    else if (n > 8 && n <= 12) Object.assign(s, { belt: true, missing: n <= 10 ? 2 : 3, inner: 3 });
    else if (n > 12) Object.assign(s, { branch: n % 2 === 0 || n > 16, belt: n % 2 === 1 || n > 18, missing: 3, inner: n % 2 === 0 || n > 16 ? 2 : 3, loop: true, decoys: 1 });
    else if (n > 2) Object.assign(s, { inner: 3, loop: true });
  }
  return s;
}

const Y0 = 130, Y1 = 588;
interface Node extends Pt { s: Size; parent: number; belt: boolean }

const fits = (p: Pt, s: Size) => p.y - outer(s) >= Y0 && p.y + outer(s) <= Y1;
/** Abstand Punkt - Strecke */
function segDist(p: Pt, a: Pt, b: Pt) {
  const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
}
const clear = (nodes: Node[], p: Pt, s: Size, except: number) => nodes.every((q, i) => i === except || dist(p, q) > PR[s] + PR[q.s] + 20);

function grow(R: Rng, nodes: Node[], from: number, s: Size, belt: boolean, spread: number, bias: number): number {
  const a = nodes[from];
  for (let k = 0; k < 30; k++) {
    const ang = bias + (R.next() - 0.5) * 2 * spread;
    const d = belt ? R.int(250, 290) : PR[a.s] + PR[s];
    const p = { x: a.x + Math.cos(ang) * d, y: a.y + Math.sin(ang) * d };
    if (!fits(p, s) || !clear(nodes, p, s, belt ? -1 : from)) continue;
    if (belt && (d <= PR[a.s] + PR[s] + 60 || nodes.some((q, i) => i !== from && segDist(q, a, p) < outer(q.s) + 30))) continue;
    if (nodes.some((q, i) => q.belt && i !== from && q.parent !== from && segDist(p, q, nodes[q.parent]) < outer(s) + 24)) continue;
    nodes.push({ ...p, s, parent: from, belt });
    return nodes.length - 1;
  }
  return -1;
}

function attempt(R: Rng, l: LevelInfo, sp: Spec): Board | null {
  const size = () => R.pick(sp.sizes);
  const nodes: Node[] = [{ x: 0, y: sp.branch ? 360 : R.int(270, 450), s: 1, parent: -1, belt: false }];
  let tip = 0;
  const main: number[] = [];
  const beltAt = sp.belt ? R.int(1, Math.max(1, sp.inner - 1)) : -1;
  for (let i = 0; i <= sp.inner; i++) {
    const last = i === sp.inner;
    tip = grow(R, nodes, tip, last ? 1 : size(), i === beltAt, sp.flat ? 0 : 1.15, sp.branch && i > 0 ? -0.55 : 0);
    if (tip < 0) return null;
    main.push(tip);
  }
  const targets: number[] = [tip];
  const branchNodes: number[] = [];
  if (sp.branch) {
    let t = main[R.int(0, main.length - 3 < 0 ? 0 : main.length - 3)];
    for (let i = 0; i < 2; i++) { t = grow(R, nodes, t, i === 1 ? 1 : size(), false, 0.8, i ? 0.25 : 1); if (t < 0) return null; branchNodes.push(t); }
    targets.push(t);
  }
  // Maschinen rechts daneben
  const maxX = Math.max(...targets.map((i) => nodes[i].x)), mxRel = maxX + outer(1) + 135;
  if (nodes.some((q) => q.x + outer(q.s) > mxRel - 108) || nodes.some((q) => q.x < nodes[0].x - 20)) return null;
  const ys = targets.map((i) => nodes[i].y);
  let mys: number[];
  if (targets.length === 1) mys = [Math.max(260, Math.min(470, ys[0]))];
  else {
    if (Math.abs(ys[0] - ys[1]) < 130) return null;
    mys = ys[0] < ys[1] ? [240, 478] : [478, 240];
  }
  for (let k = 0; k < targets.length; k++) {
    const p = nodes[targets[k]], m = { x: mxRel - 80, y: mys[k] };
    if (nodes.some((q, i) => i !== targets[k] && segDist(q, p, m) < outer(q.s) + 12)) return null;
  }
  const left = nodes[0].x - 150, right = mxRel + 108;
  if (right - left > 1100) return null;
  // fehlende Räder: aus den Zwischenrädern (nicht Motor, nicht Ziel)
  const free = nodes.map((_, i) => i).filter((i) => i > 0 && !targets.includes(i));
  if (free.length < sp.missing) return null;
  let miss: number[];
  if (sp.branch && branchNodes.length) {
    // mindestens eines im Seitenzweig
    const b = R.pick(branchNodes.slice(0, -1));
    const onMain = R.shuffle(free.filter((i) => main.includes(i)));
    miss = [onMain[0], b, ...R.shuffle(free.filter((i) => i !== b && i !== onMain[0]))].filter((i) => i !== undefined).slice(0, sp.missing);
  } else miss = R.shuffle(free).slice(0, sp.missing);
  miss.sort((a, b) => a - b);
  const pegs: Peg[] = nodes.map((q, i) => ({ x: q.x, y: q.y, fixed: miss.includes(i) ? null : q.s }));
  const sol: (Size | null)[] = pegs.map((_, i) => (miss.includes(i) ? nodes[i].s : null));
  const belts: [number, number][] = [];
  nodes.forEach((q, i) => { if (q.belt) belts.push([q.parent, i]); });
  const tray: Size[] = miss.map((i) => nodes[i].s);
  const free2 = (p: Pt) => p.y > Y0 + 60 && p.y < Y1 - 60 && p.x > nodes[0].x + 40 && p.x < mxRel - 170 && pegs.every((q) => dist(p, q) > 112)
    && targets.every((t, k) => segDist(p, nodes[t], { x: mxRel - 80, y: mys[k] }) > 40);
  // Sackgassen-/Schleifen-Zapfen: passt zu zwei Nachbarn -> klemmt lustig
  if (sp.loop) {
    for (const i of R.shuffle(free)) {
      const a = nodes[i], b = nodes[a.parent];
      if (a.belt) continue;
      const s: Size = 1, r1 = PR[b.s] + PR[s], r2 = PR[a.s] + PR[s], d = dist(a, b);
      const x = (r1 * r1 - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r1 * r1 - x * x));
      const ux = (a.x - b.x) / d, uy = (a.y - b.y) / d;
      const p = [1, -1].map((k) => ({ x: b.x + ux * x - k * uy * h, y: b.y + uy * x + k * ux * h })).find((p) => free2(p) && fits(p, s));
      if (p) { pegs.push({ ...p, fixed: null }); sol.push(null); if (tray.length < 5) tray.push(s); break; }
    }
  }
  for (let e = 0, k = 0; e < sp.extra && k < 60; k++) {
    const p = { x: R.int(nodes[0].x, mxRel), y: R.int(Y0, Y1) };
    if (free2(p)) { pegs.push({ ...p, fixed: null }); sol.push(null); e++; }
  }
  for (let i = 0; i < sp.decoys && tray.length < 6; i++) {
    const other = ([0, 1, 2] as Size[]).filter((s) => !tray.includes(s));
    tray.push(other.length ? R.pick(other) : size());
  }
  // zentrieren
  const shift = 600 - (left + right) / 2;
  for (const p of pegs) p.x = Math.round((p.x + shift) * 10) / 10;
  for (const p of pegs) p.y = Math.round(p.y * 10) / 10;
  const first = (l.n - 1 + (l.tier - 1) * 3) % 7;
  const b: Board = { pegs, motor: 0, belts, sol, tray: R.shuffle(tray), targets: targets.map((peg, k) => ({ peg, dir: 0, kind: (first + k * 3) % 7, mx: mxRel + shift, my: mys[k] })) };
  // Lösung muss wirklich funktionieren, Startzustand darf nicht
  const full = pegs.map((p, i) => p.fixed ?? sol[i]);
  const s = spin(b, full, 0);
  if (s.jam.some(Boolean) || b.targets.some((t) => s.rate[t.peg] === 0)) return null;
  for (let i = 0; i < full.length; i++) for (let j = i + 1; j < full.length; j++) if (full[i] !== null && full[j] !== null && overlaps(pegs[i], full[i]!, pegs[j], full[j]!)) return null;
  if (b.targets.some((t) => driven(b, spin(b, pegs.map((p) => p.fixed), 0), t))) return null;
  if (sp.arrow) for (const t of b.targets) t.dir = Math.sign(s.rate[t.peg]) as 1 | -1;
  return b;
}

const cache = new Map<string, Board>();
export function makeBoard(l: LevelInfo): Board {
  let b = cache.get(l.id);
  if (!b) {
    const R = rng(l.id), sp = spec(l);
    for (let k = 0; k < 60000 && !b; k++) {
      // Notnagel: Extras weglassen, falls der Platz nicht reicht
      const a = attempt(R, l, k > 40000 ? { ...sp, branch: false, belt: false, inner: Math.max(2, sp.inner - 1), missing: Math.min(2, sp.missing) } : sp);
      if (a) b = a;
    }
    if (!b) throw new Error(`kein Getriebe für ${l.id}`);
    cache.set(l.id, b);
  }
  return b;
}
