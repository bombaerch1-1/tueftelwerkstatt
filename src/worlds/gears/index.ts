import type { G, Gesture, LevelInfo, Pt, Puzzle, PuzzleCtx, View, World } from '../../core/types';
import { makeLevels } from '../../core/types';
import { C, at, bench, box, circle, gear, glow, line, screw } from '../../core/art';
import { Drag } from '../../core/ui';
import { dist } from '../../core/util';
import { arrow, belt, cog, COLORS, machine, motor, peg } from './draw';
import { driven, makeBoard, outer, overlaps, spin, type Board, type Size, type Spin } from './gen';

interface Gear { size: Size; peg: number; slot: number; off: Pt; wob: number }
const TRAY_Y = 692, TK = 0.9, SNAP = 90;

class Gears implements Puzzle {
  private b: Board; private gears: Gear[]; private drag: Drag<Gear>; private s!: Spin; private angle = 0; private t = 0;
  private ang: number[]; private mAng: number[]; private on: boolean[]; private solvedT = 0; private sent = false; private boost = 0; private shake: number[];
  constructor(level: LevelInfo, private ctx: PuzzleCtx) {
    this.b = makeBoard(level);
    this.gears = this.b.tray.map((size, slot) => ({ size, slot, peg: -1, off: { x: 0, y: 0 }, wob: 0 }));
    this.ang = this.b.pegs.map((_, i) => i * 0.37); this.shake = this.b.pegs.map(() => 0);
    this.mAng = this.b.targets.map(() => 0); this.on = this.b.targets.map(() => false);
    this.drag = new Drag<Gear>({
      pick: (p) => {
        let best: Gear | null = null, bd = 1e9;
        for (const q of this.gears) { const d = dist(p, this.pos(q)); if (d < Math.max(68, outer(q.size) * (q.peg < 0 ? TK : 1)) && d < bd) { bd = d; best = q; } }
        return best;
      },
      pos: (q) => this.pos(q),
      drop: (q, p) => this.drop(q, p),
    });
    this.recalc();
  }
  private slotPos(i: number): Pt { const n = this.b.tray.length, w = Math.min(190, 1100 / n); return { x: 600 + (i - (n - 1) / 2) * w, y: TRAY_Y }; }
  private pos(q: Gear): Pt { return q.peg < 0 ? this.slotPos(q.slot) : this.b.pegs[q.peg]; }
  private sizes(): (Size | null)[] {
    const out = this.b.pegs.map((p) => p.fixed);
    for (const q of this.gears) if (q.peg >= 0) out[q.peg] = q.size;
    return out;
  }
  private recalc() { this.s = spin(this.b, this.sizes(), this.angle); }
  private get solved() { return this.b.targets.every((t) => driven(this.b, this.s, t)); }

  private send(q: Gear, from: Pt) {
    q.peg = -1; const to = this.slotPos(q.slot); q.off = { x: from.x - to.x, y: from.y - to.y };
  }
  private drop(q: Gear, p: Pt) {
    if (this.sent) return;
    let best = -1, bd = SNAP;
    this.b.pegs.forEach((pg, i) => { const d = dist(p, pg); if (d < bd) { bd = d; best = i; } });
    const old = q.peg;
    if (best < 0) { this.send(q, p); this.ctx.sfx.tap(); this.recalc(); return; }
    const pg = this.b.pegs[best], sizes = this.sizes(); if (old >= 0) sizes[old] = this.b.pegs[old].fixed;
    const hit = sizes.findIndex((s, i) => s !== null && i !== best && overlaps(pg, q.size, this.b.pegs[i], s));
    if (pg.fixed !== null || hit >= 0) {
      this.ctx.sfx.nope(); this.shake[hit >= 0 ? hit : best] = 0.5; this.ctx.fx.puff(pg.x, pg.y, 5); this.send(q, p); this.recalc(); return;
    }
    const other = this.gears.find((o) => o !== q && o.peg === best);
    if (other) this.send(other, pg);
    q.peg = best; q.off = { x: p.x - pg.x, y: p.y - pg.y }; q.wob = 0.3;
    this.ctx.sfx.snap(); this.ctx.fx.sparks(pg.x, pg.y, 9);
    const before = this.s; this.recalc();
    if (this.s.jam[best]) { this.ctx.sfx.boing(); this.ctx.say('Huch, das klemmt! Nimm ein Rad wieder weg.'); }
    else if (this.s.rate[best] !== 0 && before.rate[best] === 0) this.ctx.sfx.good();
  }

  update(dt: number) {
    this.t += dt; this.boost = Math.max(0, this.boost - dt);
    this.angle += dt * 1.3 * (1 + this.boost * 3);
    this.recalc();
    this.s.rate.forEach((r, i) => { if (r !== 0) this.ang[i] = this.s.phase[i]; });
    for (const q of this.gears) { const k = Math.exp(-dt * 14); q.off.x *= k; q.off.y *= k; q.wob = Math.max(0, q.wob - dt); }
    this.shake = this.shake.map((v) => Math.max(0, v - dt));
    this.b.targets.forEach((tg, k) => {
      const ok = driven(this.b, this.s, tg), r = this.s.rate[tg.peg];
      if (r !== 0) this.mAng[k] += r * dt * 2;
      if (ok && !this.on[k]) { this.ctx.sfx.bell(); this.ctx.fx.sparks(tg.mx, tg.my - 40, 14); }
      this.on[k] = ok;
    });
    if (this.solved && !this.drag.active) {
      this.solvedT += dt;
      if (this.on.length && this.solvedT > 0.2) this.ctx.sfx.motor();
      if (!this.sent && this.solvedT > 0.95) { this.sent = true; this.ctx.win(); }
    } else if (!this.sent) this.solvedT = 0;
  }

  draw(g: G, v: View) {
    bench(g, v, '#f8e3ae');
    const b = this.b, sizes = this.sizes();
    // Antriebsstangen zu den Maschinen
    for (const tg of b.targets) {
      const p = b.pegs[tg.peg], ex = tg.mx - 90;
      line(g, [p.x, p.y, ex, tg.my], C.ink, 22); line(g, [p.x, p.y, ex, tg.my], C.metal, 12);
    }
    for (const [i, j] of b.belts) belt(g, b.pegs[i].x, b.pegs[i].y, b.pegs[j].x, b.pegs[j].y, this.s.rate[i] * this.t * 24);
    b.pegs.forEach((p) => { if (p.fixed === null) { circle(g, p.x, p.y, 40, 'rgba(168,113,61,.2)', 0); peg(g, p.x, p.y); } });
    motor(g, b.pegs[0].x, b.pegs[0].y, this.angle, this.t);
    b.targets.forEach((tg, k) => machine(g, tg.kind, tg.mx, tg.my, this.mAng[k], this.t, this.on[k], tg.dir !== 0 && !this.on[k] && this.s.rate[tg.peg] !== 0));
    // feste Räder
    b.pegs.forEach((p, i) => {
      if (p.fixed === null) return;
      const isT = b.targets.some((t) => t.peg === i), sh = this.shake[i], jam = this.s.jam[i];
      const dx = sh ? Math.sin(sh * 60) * 5 : 0, wob = jam ? Math.sin(this.t * 25) * 0.05 : 0;
      cog(g, p.x + dx, p.y, p.fixed, this.ang[i] + wob, i === b.motor ? C.orange : isT ? C.yellow : C.metal);
      if (i !== b.motor && !isT) screw(g, p.x, p.y, 8, this.ang[i]);
      if (jam) this.jam(g, p.x, p.y - outer(p.fixed) * 0.6);
    });
    // Ablage
    box(g, 30, 602, 1140, 182, 28, C.wood); box(g, 46, 616, 1108, 154, 20, C.woodD, 3);
    b.tray.forEach((_, i) => { const s = this.slotPos(i); circle(g, s.x, s.y, 30, 'rgba(0,0,0,.18)', 0); circle(g, s.x, s.y, 9, C.metalD, 3); });
    const held = this.drag.active ? this.drag.item : null;
    if (held) b.pegs.forEach((p) => {
      if (p.fixed !== null) return;
      const near = dist(p, this.drag.at) < SNAP, ok = !sizes.some((s, i) => s !== null && b.pegs[i] !== p && i !== held.peg && overlaps(p, held.size, b.pegs[i], s));
      if (near) { glow(g, p.x, p.y, outer(held.size) + 30, ok ? '120,220,120' : '255,150,110', 0.8); circle(g, p.x, p.y, outer(held.size), null, 5, C.white); }
    });
    for (const q of this.gears) {
      if (q === held) continue;
      const p = this.pos(q), jam = q.peg >= 0 && this.s.jam[q.peg], sh = q.peg >= 0 ? this.shake[q.peg] : 0;
      const x = p.x + q.off.x + (sh ? Math.sin(sh * 60) * 5 : 0), y = p.y + q.off.y;
      if (this.drag.selected === q) glow(g, x, y, outer(q.size) + 28, '255,255,255', 0.95);
      const rot = q.peg >= 0 ? this.ang[q.peg] + (jam ? Math.sin(this.t * 25) * 0.07 : 0) : 0;
      cog(g, x, y, q.size, rot, COLORS[q.size], (q.peg < 0 ? TK : 1) * (1 + Math.sin(q.wob * 10) * 0.08 * q.wob));
      if (jam) this.jam(g, x, y - outer(q.size) * 0.6);
    }
    // Richtungspfeile
    b.targets.forEach((tg, k) => {
      if (!tg.dir) return;
      const p = b.pegs[tg.peg], col = this.on[k] ? C.green : C.red;
      arrow(g, p.x, p.y, 34, tg.dir, col, this.on[k] ? 0 : Math.sin(this.t * 3) * 0.18);
      arrow(g, tg.mx + 66, tg.my - 68, 28, tg.dir, col);
    });
    if (held) { circle(g, this.drag.at.x, this.drag.at.y + 14, outer(held.size), 'rgba(29,58,69,.16)', 0); cog(g, this.drag.at.x, this.drag.at.y, held.size, 0, COLORS[held.size], 1.04); }
  }
  private jam(g: G, x: number, y: number) {
    at(g, x, y, () => { for (let i = -1; i <= 1; i++) line(g, [i * 16, 0, i * 24, -18 - Math.abs(Math.sin(this.t * 12 + i)) * 8], C.redD, 6); });
  }

  down(p: Pt) {
    if (this.sent) return false;
    if (this.drag.down(p)) return true;
    const b = this.b;
    if (dist(p, { x: b.pegs[0].x - 60, y: b.pegs[0].y }) < 100) { this.boost = 0.8; this.ctx.sfx.motor(); this.ctx.fx.sparks(p.x, p.y, 7); return true; }
    const i = b.pegs.findIndex((q) => q.fixed !== null && dist(p, q) < outer(q.fixed));
    if (i >= 0) { this.shake[i] = 0.4; this.ctx.sfx.boing(); return true; }
    const k = b.targets.findIndex((t) => Math.abs(p.x - t.mx) < 100 && Math.abs(p.y - t.my) < 105);
    if (k >= 0) { this.mAng[k] += 0.4; this.ctx.sfx.bell(); this.ctx.fx.sparks(p.x, p.y, 7); return true; }
    this.ctx.fx.puff(p.x, p.y, 3); this.ctx.sfx.bump(0.3); return false;
  }
  move(p: Pt) { this.drag.move(p); }
  up(p: Pt) { this.drag.up(p); this.recalc(); }

  hint(): Gesture | null {
    if (this.sent || this.solved) return null;
    const { sol, pegs } = this.b;
    const path = (q: Gear, to: Pt): Gesture => { const a = this.pos(q); return { kind: 'drag', path: [{ x: a.x, y: a.y }, { x: to.x, y: to.y }] }; };
    // Erst falsche Räder zurück in die Ablage
    const bad = this.gears.find((q) => q.peg >= 0 && sol[q.peg] !== q.size);
    if (bad) return path(bad, this.slotPos(bad.slot));
    for (let i = 0; i < pegs.length; i++) {
      if (sol[i] === null || this.gears.some((q) => q.peg === i)) continue;
      const q = this.gears.find((o) => o.peg < 0 && o.size === sol[i]);
      if (q) return path(q, pegs[i]);
    }
    return null;
  }
}

const world: World = {
  id: 'gears', title: 'Zahnräder', color: '#f2c879', dark: C.yellowD,
  icon(g, x, y, s, t) {
    at(g, x, y, () => {
      const a = t * 0.9;
      // 12 und 8 Zähne: gleiche Teilung, Zahn trifft Lücke
      const f = Math.atan2(36, 46), r2 = f + Math.PI - (0.5 - (f - a) / (Math.PI / 6)) * (Math.PI / 4);
      gear(g, -16, -12, 36, 12, a, C.red, 4, 10);
      gear(g, -16 + Math.cos(f) * 55, -12 + Math.sin(f) * 55, 27, 8, r2, C.blue, 4, 10);
    }, 0, s / 100);
  },
  levels: makeLevels('gears', [18, 22, 20]),
  intro(l) {
    if (l.tier === 1) return 'Zieh das Zahnrad auf den Stift, damit sich alles dreht.';
    if (l.tier === 2) return 'Welches Zahnrad passt? Verbinde den Motor mit der Maschine.';
    if ((l.n > 4 && l.n <= 8) || (l.n > 12 && (l.n % 2 === 0 || l.n > 16))) return 'Zwei Maschinen! Bring beide in Pfeilrichtung zum Drehen.';
    if (l.n > 8) return 'Der Riemen hilft. Dreh die Maschine in Pfeilrichtung.';
    return 'Die Maschine soll sich so drehen, wie der Pfeil zeigt.';
  },
  create: (level, ctx) => new Gears(level, ctx),
};
export default world;
