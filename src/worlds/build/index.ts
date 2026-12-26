import { makeLevels, type G, type Gesture, type LevelInfo, type Pt, type Puzzle, type PuzzleCtx, type World } from '../../core/types';
import { C, at, bench, circle, gear, ink, rr, screw } from '../../core/art';
import { Drag } from '../../core/ui';
import { clamp, dist, ease, lerp, pop, rng } from '../../core/util';
import { bounds, measure, sil, wh, bx, type Box, type D, type Model } from './kit';
import { PAN, isDark, scenery } from './scene';
import { T1 } from './tier1';
import { T2 } from './tier2';
import { T3 } from './tier3';

const MODELS: Model[][] = [T1, T2, T3];
/** Dauerklänge laufen mit, alles andere spielt einmal. */
const LASTING = new Set<string>(['water', 'wind', 'motor', 'engine', 'steam', 'fire']);
export const modelOf = (l: LevelInfo) => MODELS[l.tier - 1][l.n - 1];
/** So viele Teile liegen gleichzeitig in der Ablage (je Stufe). */
const SLOTS = [6, 8, 9];
const DARK = '#48707e', DARK2 = '#6f93a1', EDGE = '#fff4dc';

function chain(g: G, m: Model, i: number, t: number) {
  const p = m.parts[i]; if (p.on !== undefined) chain(g, m, p.on, t);
  if (t > 0 && p.mv) { const [dx, dy, r = 0, s = 1] = p.mv(t), b = bounds(p), [px, py] = p.pv ?? [b.x, b.y]; g.translate(px + dx, py + dy); if (r) g.rotate(r); if (s !== 1) g.scale(s, s); g.translate(-px, -py); }
}
function drawPart(g: G, m: Model, i: number, t: number) { g.save(); chain(g, m, i, t); m.parts[i].d(g, t); g.restore(); }
function whole(g: G, m: Model, t: number) {
  g.save(); if (t > 0 && m.mv) { const [dx, dy, r = 0] = m.mv(t); g.translate(600 + dx, 365 + dy); g.rotate(r); g.translate(-600, -365); }
  if (t > 0) m.back?.(g, t); for (let i = 0; i < m.parts.length; i++) drawPart(g, m, i, t); if (t > 0) m.front?.(g, t); g.restore();
}

/** Ein Teil in der Ablage. i < Anzahl Modellteile: gehört zum Modell, sonst Quatsch-Teil. */
interface Piece { i: number; d: D; b: Box; home: Pt; x: number; y: number; s: number; ts: number; slot: number; placed: boolean; pop: number; wob: number }

class Build implements Puzzle {
  private pcs: Piece[]; private drag: Drag<Piece>; private live = 0; private won = false; private count = 0; private t = 0; private flash: number[] = []; private flashT = 0; private R: number; private sndT = 0; private slotX: (k: number) => number;
  constructor(private m: Model, private l: LevelInfo, private ctx: PuzzleCtx) {
    const ds: { i: number; d: D; b: Box }[] = m.parts.map((p, i) => ({ i, d: p.d, b: bounds(p) })); (m.decoys ?? []).forEach((d, k) => ds.push({ i: m.parts.length + k, d, b: measure(d) }));
    const order = rng(l.id).shuffle(ds), n = Math.min(order.length, SLOTS[l.tier - 1]), st = Math.min(230, 1090 / n), M = Math.max(...ds.map((o) => Math.max(o.b.w, o.b.h)));
    this.slotX = (k) => 600 + (k - (n - 1) / 2) * st; this.pcs = order.map((o) => { const x = -900, y = 706, q = clamp((Math.max(o.b.w, o.b.h) / M) ** 0.22, 0.72, 1), ts = Math.min(1, ((st - 22) / o.b.w) * q, (124 / o.b.h) * q); return { ...o, home: { x, y }, x, y, s: ts, ts, slot: -1, placed: false, pop: 0, wob: 0 }; });
    for (let k = 0; k < n; k++) this.refill(k);
    this.R = l.tier === 1 ? 130 : l.tier === 2 ? 105 : 95;
    const half = Math.max(50, st / 2);
    this.drag = new Drag<Piece>({
      pick: (p) => this.pcs.find((c) => !c.placed && c.slot >= 0 && Math.abs(p.x - c.x) <= half && Math.abs(p.y - c.y) <= 76) ?? null,
      pos: (c) => ({ x: c.x, y: c.y }),
      drop: (c, p) => this.drop(c, p),
      tap: (c) => { c.wob = 1; },
    });
  }
  /** Freier Platz in der Ablage: das nächste Teil rückt nach. Es liegen immer mindestens zwei Teile bereit, die jetzt schon passen. */
  private refill(k: number) {
    const wait = this.pcs.filter((c) => !c.placed && c.slot < 0), fits = (c: Piece) => c.i < this.m.parts.length && !this.missing(c.i).length; if (!wait.length) return;
    const c = (this.pcs.filter((q) => !q.placed && q.slot >= 0 && fits(q)).length < 2 && wait.find(fits)) || wait[0]; c.slot = k; c.x = c.home.x = this.slotX(k); c.y = this.live ? 706 : 860; if (this.count === 0) c.y = 706;
  }
  private lift(c: Piece) { return c.b.h > 190 ? 30 : 60; }
  private isPlaced(i: number) { return this.pcs.some((c) => c.i === i && c.placed); }
  private missing(i: number) { return (this.m.parts[i]?.after ?? []).filter((a) => !this.isPlaced(a)); }
  /** Nächster passender freier Platz für ein Teil (gleiche Teile sind austauschbar). */
  private target(c: Piece, p: Pt, slack = 0): number {
    if (c.i >= this.m.parts.length) return -1; const me = this.m.parts[c.i]; let best = -1, bd = 1e9; const q = { x: p.x, y: p.y - this.lift(c) };
    this.m.parts.forEach((o, j) => {
      if (this.isPlaced(j) || !(j === c.i || (me.k && me.k === o.k))) return;
      const b = bounds(o), d = Math.min(dist(p, b), dist(q, b)), inside = Math.abs(p.x - b.x) < b.w / 2 && Math.abs(p.y - b.y) < b.h / 2;
      if ((d < this.R + slack || inside) && d < bd) { bd = d; best = j; }
    });
    return best;
  }
  private drop(c: Piece, p: Pt) {
    const { sfx, fx } = this.ctx; const j = this.target(c, p), moved = p.y < 640; c.x = p.x; c.y = p.y - this.lift(c) * (moved ? 1 : 0);
    if (j < 0) { if (moved) { sfx.nope(); c.wob = 1; } else sfx.tap(); return; }
    const miss = this.missing(j); if (miss.length) { sfx.nope(); c.wob = 1; this.flash = miss; this.flashT = 1.6; return; }
    if (j !== c.i) { const o = this.pcs.find((x) => x.i === j)!; o.i = c.i; o.d = this.m.parts[c.i].d; o.b = bounds(this.m.parts[c.i]); c.i = j; c.d = this.m.parts[j].d; c.b = bounds(this.m.parts[j]); }
    c.placed = true; const slot = c.slot; c.slot = -1; c.pop = 1; c.x = c.b.x; c.y = c.b.y; sfx.snap(); sfx.note(this.count++); fx.sparks(c.x, c.y, 14); fx.puff(c.x, c.y, 4);
    if (this.l.tier < 3) this.ctx.say(`${this.m.parts[j].n}!`);
    if (this.m.parts.every((_, i) => this.isPlaced(i))) { this.live = 0.0001; sfx.power(); } else this.refill(slot);
  }
  update(dt: number) {
    this.t += dt; this.flashT = Math.max(0, this.flashT - dt);
    for (const c of this.pcs) {
      c.pop = Math.max(0, c.pop - dt * 1.8); c.wob = Math.max(0, c.wob - dt * 2.2); if (c.placed || c.slot < 0) continue;
      const held = this.drag.item === c && this.drag.active, k = 1 - Math.exp(-dt * 14); c.s = lerp(c.s, held ? 1 : c.ts, k);
      if (!held) { c.x = lerp(c.x, c.home.x, k * 0.7); c.y = lerp(c.y, c.home.y, k * 0.7); }
    }
    if (this.live) {
      this.live += dt; this.sndT -= dt; if (this.m.snd && this.sndT <= 0 && this.live > 0.25 && !this.won) { this.sndT = LASTING.has(this.m.snd) ? 0.1 : 9; this.ctx.sfx[this.m.snd](); }
      if (this.live > 1.55 && !this.won) { this.won = true; this.ctx.win(); }
    }
  }
  draw(g: G, v: { x: number; y: number; w: number; h: number }) {
    const m = this.m, dark = isDark(m); bench(g, v, '#a9d8a0', 'rgba(255,255,255,.2)');
    const t = Math.max(0, this.live - 0.3); scenery(g, m, t);
    if (!this.live) { rr(g, 40, 626, 1120, 158, 34); ink(g, C.woodD, 6); rr(g, 52, 636, 1096, 138, 26); ink(g, C.cream, 0); }
    else { const k = ease(clamp(this.live * 2, 0, 1)); g.save(); g.translate(0, k * 220); rr(g, 40, 626, 1120, 158, 34); ink(g, C.woodD, 6); rr(g, 52, 636, 1096, 138, 26); ink(g, C.cream, 0); for (const c of this.pcs) if (!c.placed && c.slot >= 0) this.piece(g, c, c.x, c.y); g.restore(); }
    g.save(); rr(g, PAN.x, PAN.y, PAN.w, PAN.h, 36); g.clip();
    if (this.live) { whole(g, m, t); }
    else {
      const act = this.drag.active ? this.drag.item : this.drag.selected, near = act && this.drag.active ? this.target(act, this.drag.posOf(act)) : -1;
      const ghost = (i: number, lock: boolean) => {
        const p = m.parts[i], fit = act && act.i < m.parts.length && (act.i === i || (m.parts[act.i].k && m.parts[act.i].k === p.k)), fl = this.flashT > 0 && this.flash.includes(i);
        const hot = fl ? Math.sin(this.t * 12) > 0 : near === i || (fit && this.l.tier === 1 && Math.sin(this.t * 7) > 0);
        sil(g, p.d, hot ? C.yellow : lock ? (dark ? '#56707b' : '#93aeb6') : dark ? (i % 2 ? '#93afba' : '#6f8d9a') : i % 2 ? DARK : DARK2, dark ? C.ink : EDGE);
      };
      const free = m.parts.map((_, i) => !this.isPlaced(i)), locked = m.parts.map((_, i) => free[i] && this.missing(i).length > 0);
      m.parts.forEach((_, i) => { if (locked[i]) ghost(i, true); });
      m.parts.forEach((p, i) => {
        if (locked[i]) return; if (free[i]) { ghost(i, false); return; }
        const c = this.pcs.find((x) => x.i === i)!; if (c.pop > 0) { const k = 1 + 0.12 * Math.sin((1 - c.pop) * 9) * c.pop; at(g, c.b.x, c.b.y, () => { g.translate(-c.b.x, -c.b.y); p.d(g, 0); }, 0, k); } else if (c.wob > 0) at(g, c.b.x, c.b.y, () => { g.translate(-c.b.x, -c.b.y); p.d(g, 0); }, Math.sin(this.t * 24) * 0.05 * c.wob); else p.d(g, 0);
      });
    }
    g.restore();
    for (const c of this.pcs) if (c.placed && c.pop > 0) { const k = pop((1 - c.pop) * 4) * Math.min(1, c.pop * 4); screw(g, c.b.x, c.b.y, 20 * Math.max(0.01, k), (1 - c.pop) * 14); }
    if (!this.live) {
      for (const c of this.pcs) if (!c.placed && c.slot >= 0 && !(this.drag.item === c && this.drag.active)) this.piece(g, c, c.x, c.y, this.drag.selected === c);
      const c = this.drag.item; if (c && this.drag.active) { let q = this.drag.posOf(c); q = { x: q.x, y: q.y - this.lift(c) * clamp((c.home.y - q.y) / 60 + 0.4, 0, 1) }; const j = this.target(c, this.drag.at); if (j >= 0) { const b = bounds(m.parts[j]); q = { x: lerp(q.x, b.x, 0.45), y: lerp(q.y, b.y, 0.45) }; } this.piece(g, c, q.x, q.y); }
    }
  }
  private piece(g: G, c: Piece, x: number, y: number, sel = false) {
    if (sel) { circle(g, c.x, c.y, 66 + Math.sin(this.t * 7) * 4, 'rgba(255,243,168,.75)', 5, C.cream); }
    at(g, x, y, () => { g.translate(-c.b.x, -c.b.y); c.d(g, 0); }, Math.sin(this.t * 22) * 0.12 * c.wob + (sel ? Math.sin(this.t * 6) * 0.04 : 0), c.s);
  }
  down(p: Pt) {
    if (this.live) { this.ctx.fx.sparks(p.x, p.y, 6); return true; } if (this.drag.down(p)) return true;
    for (let k = this.pcs.length - 1; k >= 0; k--) { const c = this.pcs[k]; if (c.placed && Math.abs(p.x - c.b.x) < c.b.w / 2 && Math.abs(p.y - c.b.y) < c.b.h / 2) { c.wob = 1; this.ctx.sfx.boing(); return true; } }
    this.ctx.sfx.tap(); this.ctx.fx.puff(p.x, p.y, 3); return false;
  }
  move(p: Pt) { this.drag.move(p); }
  up(p: Pt) { this.drag.up(p); }
  hint(): Gesture | null {
    if (this.live) return null;
    const c = this.pcs.filter((x) => !x.placed && x.slot >= 0 && x.i < this.m.parts.length && !this.missing(x.i).length).sort((a, b) => a.i - b.i)[0]; if (!c) return null;
    return { kind: 'drag', path: [{ x: c.x, y: c.y }, { x: c.b.x, y: c.b.y }] };
  }
}

const frame = new Map<Model, Box>();
/** Gemeinsamer Rahmen aller Teile, für die Vorschaubilder. */
function frameOf(m: Model): Box {
  let f = frame.get(m); if (f) return f; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of m.parts) { const b = bounds(p); x0 = Math.min(x0, b.x - b.w / 2); x1 = Math.max(x1, b.x + b.w / 2); y0 = Math.min(y0, b.y - b.h / 2); y1 = Math.max(y1, b.y + b.h / 2); }
  f = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 }; frame.set(m, f); return f;
}

const world: World & { thumb(g: G, l: LevelInfo, x: number, y: number, s: number, done: boolean): void } = {
  id: 'build', title: 'Zusammenbauen', color: '#a9d8a0', dark: C.greenD,
  icon(g, x, y, s, t) {
    at(g, x, y, () => {
      const up = Math.abs(Math.sin(t * 2.2)) * 16; gear(g, 46, -18 - up, 24, 9, t, C.yellow, 5);
      bx(g, -58, -14, 116, 42, 12, C.red); bx(g, -44, -44 - up * 0.6, 52, 34, 10, C.blue); wh(g, -32, 32, 21, t * 1.5, C.yellow); wh(g, 32, 32, 21, t * 1.5, C.yellow);
    }, 0, s / 130);
  },
  levels: makeLevels('build', [18, 18, 18]),
  intro: (l) => `Bau ${modelOf(l).name} zusammen!`,
  create: (l, ctx) => new Build(modelOf(l), l, ctx),
  thumb(g, l, x, y, s, done) {
    const m = modelOf(l), f = frameOf(m), k = Math.min((s * 1.12) / f.w, s / f.h);
    at(g, x, y, () => { g.translate(-f.x, -f.y); for (const p of m.parts) if (done) p.d(g, 0); else sil(g, p.d, '#7f9aa3', EDGE, 4.6); }, 0, k);
  },
};
export default world;
