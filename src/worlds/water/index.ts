import type { G, Gesture, LevelInfo, Pt, Puzzle, PuzzleCtx, View, World } from '../../core/types';
import { makeLevels } from '../../core/types';
import { C, at, bench, box, circle, line, rr, ink, screw } from '../../core/art';
import { clamp } from '../../core/util';
import { bits, DX, DY, flow, makeBoard, rot, type Board, type Flow } from './gen';
import { drop, pipe, source, target } from './draw';

const LEFT = 140, RIGHT = 190;

class Pipes implements Puzzle {
  private b: Board; private f: Flow; private t = 0; private s: number; private ox: number; private oy: number;
  private spin: number[]; private wet: number[]; private fill: number[]; private done = 0; private sent = false; private warned = false;
  constructor(private level: LevelInfo, private ctx: PuzzleCtx) {
    this.b = makeBoard(level);
    const { cols, rows } = this.b;
    this.s = Math.floor(Math.min(190, (1100 - LEFT - RIGHT) / cols, 630 / rows));
    this.ox = 600 - (LEFT + cols * this.s + RIGHT) / 2 + LEFT;
    this.oy = 455 - (rows * this.s) / 2;
    this.f = flow(this.b);
    this.spin = this.b.cells.map(() => 0); this.wet = this.b.cells.map(() => 0); this.fill = this.b.targets.map(() => 0);
  }
  private centre(i: number): Pt { return { x: this.ox + (i % this.b.cols + 0.5) * this.s, y: this.oy + (Math.floor(i / this.b.cols) + 0.5) * this.s }; }

  update(dt: number) {
    this.t += dt;
    const f = this.f;
    // nach dem Lösen läuft auch ein langer Weg in unter einer Sekunde voll
    const speed = f.solved ? Math.max(9, (f.max + 1) / 0.8) : 9;
    this.spin = this.spin.map((v) => Math.max(0, v - dt * 7));
    // Wasser läuft Rohr für Rohr
    this.b.cells.forEach((_, i) => {
      const d = f.dist[i];
      if (d < 0 || this.spin[i] > 0) { this.wet[i] = 0; return; }
      const prev = d === 0 || this.neighbourFull(i);
      if (prev && this.wet[i] < 1) { this.wet[i] = Math.min(1, this.wet[i] + dt * speed); if (this.wet[i] === 1) this.ctx.sfx.note(Math.min(d, 14)); }
      else if (!prev) this.wet[i] = 0;
    });
    const run = this.wet.filter((w) => w > 0).length, out = this.fill.filter((v) => v > 0).length; if (run && dt && !this.sent) this.ctx.sfx.water(Math.min(1, 0.3 + run * 0.02 + out * 0.3), out ? 1 : 0.86);
    this.b.targets.forEach((tg, k) => {
      const i = tg.row * this.b.cols + this.b.cols - 1;
      const on = f.hit[k] && this.wet[i] >= 1 && (tg.kind === 'cat' || f.liquid[i] === tg.liquid) && !f.mixed;
      const before = this.fill[k];
      this.fill[k] = clamp(this.fill[k] + (on ? dt * 2.2 : -dt * 3), 0, 1);
      if (on && before === 0) {
        const x = this.ox + this.b.cols * this.s + 110, y = this.centre(i).y;
        this.ctx.sfx.splash(); this.ctx.fx.drops(x, y, 8, tg.liquid ? C.orange : C.water);
        if (tg.kind === 'cat') { this.ctx.sfx.meow(); if (!this.warned) { this.warned = true; this.ctx.say('Miau! Die Katze wird nass. Dreh den Hahn zu.'); } }
      }
    });
    if (f.solved) {
      this.done += dt;
      if (!this.sent && this.done > Math.min(1.2, (f.max + 1) / speed + 0.4)) { this.sent = true; this.ctx.win(); }
    }
  }
  private neighbourFull(i: number) {
    const d = this.f.from[i], j = i + DX[d] + DY[d] * this.b.cols;
    return this.wet[j] >= 1;
  }

  draw(g: G, v: View) {
    bench(g, v, '#cdeaf5');
    const { cols, rows, cells } = this.b, s = this.s;
    box(g, this.ox - 16, this.oy - 16, cols * s + 32, rows * s + 32, 26, C.wood);
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) screw(g, this.ox - 6 + x * (cols * s + 12), this.oy - 6 + y * (rows * s + 12), 5, x + y);
    for (let i = 0; i < cells.length; i++) {
      const p = this.centre(i), c = cells[i];
      rr(g, p.x - s / 2 + 3, p.y - s / 2 + 3, s - 6, s - 6, 14); ink(g, c && !c.valve ? C.cream : C.paper, 2.5, C.woodD);
      if (!c) for (const [dx, dy] of [[-0.18, 0.12], [0.2, -0.15], [0.06, 0.26]]) circle(g, p.x + dx * s, p.y + dy * s, 4, C.wood, 0);
    }
    // Anschlussstutzen
    for (const q of this.b.sources) source(g, this.ox - 14, this.oy + (q.row + 0.5) * s, s, this.t, q.liquid);
    this.b.targets.forEach((tg, k) => {
      const y = this.oy + (tg.row + 0.5) * s, x = this.ox + cols * s, size = Math.min(150, s * 1.02);
      const i = tg.row * cols + cols - 1, wet = this.f.hit[k] && this.wet[i] >= 1 && !this.f.mixed;
      box(g, x, y - s * 0.13, 64, s * 0.26, 4, C.metal);
      if (wet) line(g, [x + 3, y, x + 56, y], this.f.liquid[i] ? C.orange : C.water, s * 0.13);
      // Schild: welches Ziel möchte was?
      target(g, tg.kind, x + 108, y + 2, size, this.t + k, tg.kind === 'cat' ? (wet ? 1 : 0) : this.fill[k]);
      if (tg.kind !== 'cat') { const by = y - size * 0.26; circle(g, x + 30, by - 4, 18, C.white, 3.5); drop(g, x + 30, by - 1, 9, tg.liquid); }
    });
    cells.forEach((c, i) => {
      if (!c) return;
      const p = this.centre(i), sp = this.spin[i];
      const wet = this.wet[i], liq = this.f.mixed ? 1 : Math.max(0, this.f.liquid[i]);
      at(g, p.x, p.y, () => {
        const a = -sp * sp * (Math.PI / 2);
        if (c.valve) this.valve(g, c.sol, c.open, sp, wet, this.f.from[i], liq);
        else at(g, 0, 0, () => pipe(g, c.mask, s, this.t, wet, this.f.from[i], liq), a, 1 - 0.06 * Math.sin(sp * Math.PI));
        if (this.f.mixed && wet >= 1) { circle(g, 0, 0, s * 0.13, '#8a6a4a', 4); }
      });
    });
    this.drips(g);
  }
  private valve(g: G, mask: number, open: boolean, sp: number, wet: number, from: number, liquid: number) {
    const s = this.s, vert = mask === 5;
    pipe(g, mask, s, this.t, open ? wet : 0, from, liquid);
    at(g, 0, 0, () => {
      // Hebel längs = offen, quer = zu (Form zeigt den Zustand, nicht nur die Farbe)
      circle(g, 0, 0, s * 0.23, open ? C.green : C.red, 5);
      const a = (open ? 0 : Math.PI / 2) + sp * (open ? 1 : -1) * Math.PI / 2;
      at(g, 0, 0, () => { box(g, -s * 0.38, -s * 0.085, s * 0.76, s * 0.17, s * 0.085, C.yellow, 4.5); circle(g, -s * 0.3, 0, s * 0.045, C.white, 3); circle(g, s * 0.3, 0, s * 0.045, C.white, 3); }, a);
      circle(g, 0, 0, s * 0.07, C.metal, 3.5);
    }, vert ? Math.PI / 2 : 0);
    if (!open) for (const d of bits(mask)) circle(g, DX[d] * s * 0.33, DY[d] * s * 0.33, 3, C.ink, 0);
  }
  /** Offene Enden tropfen */
  private drips(g: G) {
    const { cols, rows, cells } = this.b, s = this.s;
    cells.forEach((c, i) => {
      if (!c || this.wet[i] < 1 || !c.open) return;
      for (const d of bits(c.mask)) {
        const x = (i % cols) + DX[d], y = Math.floor(i / cols) + DY[d], j = y * cols + x;
        if (x < 0 && this.b.sources.some((q) => q.row === y)) continue;
        if (x >= cols && this.b.targets.some((q) => q.row === y)) continue;
        const inside = x >= 0 && y >= 0 && x < cols && y < rows;
        if (inside && cells[j] && cells[j]!.open && cells[j]!.mask & (1 << (d ^ 2))) continue;
        const p = this.centre(i), ex = p.x + DX[d] * s * 0.52, ey = p.y + DY[d] * s * 0.52, liq = Math.max(0, this.f.liquid[i]);
        for (let k = 0; k < 2; k++) { const u = (this.t * 1.5 + k / 2 + i * 0.13) % 1; drop(g, ex + DX[d] * u * 14 + (k - 0.5) * 6, ey + u * u * 34, 6 * (1 - u * 0.5), liq); }
      }
    });
  }

  private cellAt(p: Pt) {
    const x = Math.floor((p.x - this.ox) / this.s), y = Math.floor((p.y - this.oy) / this.s);
    return x < 0 || y < 0 || x >= this.b.cols || y >= this.b.rows ? -1 : y * this.b.cols + x;
  }
  down(p: Pt) {
    const i = this.cellAt(p), c = i < 0 ? null : this.b.cells[i];
    if (!c || this.f.solved) { this.ctx.fx.puff(p.x, p.y, 3); this.ctx.sfx.bump(0.3); return false; }
    if (c.valve) { c.open = !c.open; this.ctx.sfx.snap(); }
    else if (c.mask === 15) { this.ctx.sfx.click(); this.spin[i] = 1; return true; }
    else { c.mask = rot(c.mask); this.ctx.sfx.click(); }
    this.spin[i] = 1; this.f = flow(this.b);
    if (this.f.mixed) { this.ctx.sfx.nope(); if (!this.warned) { this.warned = true; this.ctx.say('Oh, das mischt sich! Jeder Saft braucht sein eigenes Rohr.'); } }
    return true;
  }
  move() {}
  up() {}
  hint(): Gesture | null {
    if (this.f.solved) return null;
    // Erst die Rohre nahe der Quelle
    const order = this.b.cells.map((_, i) => i).sort((a, b) => (a % this.b.cols) - (b % this.b.cols) || a - b);
    for (const i of order) {
      const c = this.b.cells[i];
      if (c && c.need && (c.valve ? c.open !== c.solOpen : c.mask !== c.sol)) return { kind: 'tap', at: this.centre(i) };
    }
    return null;
  }
}

const world: World = {
  id: 'water', title: 'Wasser-Rohre', color: '#8ccbe8', dark: C.blueD,
  icon(g, x, y, s, t) {
    at(g, x, y, () => {
      box(g, -48, -24, 52, 24, 6, C.metal);
      g.beginPath(); g.moveTo(-6, -24); g.quadraticCurveTo(34, -24, 34, 14); g.lineTo(10, 14); g.quadraticCurveTo(10, 0, -6, 0); g.closePath(); ink(g, C.metal);
      box(g, 6, 8, 32, 14, 4, C.yellow, 4);
      box(g, -28, -42, 14, 20, 3, C.metalD, 4); box(g, -43, -50, 44, 13, 6, C.red, 4);
      for (let i = 0; i < 2; i++) { const u = (t * 0.9 + i / 2) % 1; drop(g, 22, 34 + u * u * 16, 9 - u * 3, 0); }
    }, 0, s / 110);
  },
  levels: makeLevels('water', [18, 22, 20]),
  intro(l) {
    if (l.tier === 1) return 'Tipp auf die Rohre. Dreh sie, bis das Wasser ankommt.';
    if (l.tier === 2) return 'Dreh die Rohre, damit überall Wasser ankommt.';
    if (l.n >= 12 && (l.n <= 16 || l.n % 2)) return 'Wasser und Saft dürfen sich nicht mischen. Bring jedes an sein Ziel.';
    if (l.n >= 8 && l.n <= 11 || l.n >= 17) return 'Wasser für alle, aber die Katze soll trocken bleiben.';
    if (l.n >= 4 && l.n <= 7) return 'Mach die Hähne auf und dreh die Rohre richtig.';
    return 'Dreh die Rohre. Alle wollen Wasser!';
  },
  create: (level, ctx) => new Pipes(level, ctx),
};
export default world;
