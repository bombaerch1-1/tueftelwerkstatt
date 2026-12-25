import { makeLevels, type G, type Gesture, type LevelInfo, type Pt, type Puzzle, type PuzzleCtx, type View, type World } from '../../core/types';
import { C, at, box, circle, glow, line, rr, star } from '../../core/art';
import { Drag } from '../../core/ui';
import { dist, pop, rng } from '../../core/util';
import { build, solvedBy, trace, type Item, type LightLevel, type Trace } from './gen';
import { colorOf, drawFilter, drawGem, drawMirror, drawPrism, drawSocket, drawTarget, drawTorch, drawWall } from './draw';

interface Mirror { o: number; sock: Item | null; home: Pt; spin: number }

class Light implements Puzzle {
  private L: LightLevel; private t = 0; private done = 0; private sent = false; private tr!: Trace; private cell: number; private ox: number; private oy: number;
  private rot = new Map<Item, number>(); private spin = new Map<Item, number>(); private tray: Mirror[]; private drag: Drag<Mirror>; private lit = new Set<number>();
  private stars: [number, number, number][];
  constructor(private level: LevelInfo, private ctx: PuzzleCtx) {
    const L = (this.L = build(level));
    const maxW = L.tray ? 870 : 1050;
    this.cell = Math.floor(Math.min(150, maxW / L.cols, 636 / L.rows));
    this.ox = (L.tray ? 545 : 600) - (L.cols * this.cell) / 2; this.oy = 458 - (L.rows * this.cell) / 2;
    for (const it of L.items) if (it.t === 'mirror' || it.t === 'splitter') this.rot.set(it, it.o!);
    this.tray = Array.from({ length: L.tray }, (_, i) => ({ o: 0, sock: null, home: { x: 1082, y: 455 + (i - (L.tray - 1) / 2) * 140 }, spin: 0 }));
    this.drag = new Drag<Mirror>({
      pick: (p) => { let best: Mirror | null = null, bd = Math.max(64, this.cell * 0.55); for (const m of this.tray) { const d = dist(p, this.pos(m)); if (d < bd) { bd = d; best = m; } } return best; },
      pos: (m) => this.pos(m),
      drop: (m, p) => this.drop(m, p),
      tap: (m) => { if (!m.sock) return false; m.o ^= 1; m.spin = 1; this.ctx.sfx.click(); this.ctx.fx.sparks(this.pos(m).x, this.pos(m).y, 8, C.white); this.retrace(); return true; },
    });
    const r = rng(level.id + 'sky'); this.stars = Array.from({ length: 70 }, () => [r.next() * 1500 - 150, r.next() * 1000 - 100, r.next() * 3 + 1]);
    this.retrace(true);
  }
  private c(x: number, y: number): Pt { return { x: this.ox + (x + 0.5) * this.cell, y: this.oy + (y + 0.5) * this.cell }; }
  private pos(m: Mirror): Pt { return m.sock ? this.c(m.sock.x, m.sock.y) : m.home; }
  private at_(x: number, y: number) { return this.L.items.find((i) => i.x === x && i.y === y); }
  private mirrorAt = (x: number, y: number): number | null => {
    const it = this.at_(x, y); if (!it) return null;
    if (it.t === 'mirror' || it.t === 'splitter') return this.rot.get(it)!;
    if (it.t === 'socket') { const m = this.tray.find((q) => q.sock === it); return m && !(this.drag?.active && this.drag.item === m) ? m.o : null; }
    return null;
  };
  private retrace(silent = false) {
    this.tr = trace(this.L.cols, this.L.rows, this.L.items, this.mirrorAt);
    const now = new Set<number>();
    for (const it of this.L.items) {
      const k = it.y * this.L.cols + it.x;
      if (it.t === 'gem' && this.tr.gems.has(k)) now.add(k);
      if (it.t === 'target') { const got = this.tr.got.get(k) ?? 0; if (got && (!it.color || got === it.color)) now.add(k); }
    }
    let i = 0;
    if (!silent) for (const k of now) { if (!this.lit.has(k)) { const p = this.c(k % this.L.cols, Math.floor(k / this.L.cols)); this.ctx.sfx.note(now.size + i++); this.ctx.fx.sparks(p.x, p.y, 14); } }
    this.lit = now;
    if (!silent && !this.done && solvedBy(this.L, this.tr)) { this.done = 0.001; this.drag.selected = null; this.ctx.sfx.good(); }
  }
  private sockets() { return this.L.items.filter((i) => i.t === 'socket'); }
  private drop(m: Mirror, p: Pt) {
    let best: Item | null = null, bd = Math.max(95, this.cell * 0.8);
    for (const s of this.sockets()) { const d = dist(p, this.c(s.x, s.y)); if (d < bd) { bd = d; best = s; } }
    if (best) {
      const other = this.tray.find((q) => q !== m && q.sock === best); if (other) other.sock = m.sock;
      m.sock = best; this.ctx.sfx.snap(); const q = this.c(best.x, best.y); this.ctx.fx.sparks(q.x, q.y, 10, C.white);
    } else if (dist(p, m.home) < 110 || p.x > 1010) { m.sock = null; this.ctx.sfx.tap(); }
    else { this.ctx.sfx.nope(); this.ctx.fx.puff(p.x, p.y, 4); }
    this.retrace();
  }
  update(dt: number) {
    this.t += dt;
    for (const [k, v] of this.spin) this.spin.set(k, Math.max(0, v - dt * 5));
    for (const m of this.tray) m.spin = Math.max(0, m.spin - dt * 5);
    if (this.done) { this.done += dt; if (this.done > 0.9 && !this.sent) { this.sent = true; this.ctx.win(); } }
  }
  down(p: Pt) {
    if (this.done) return false;
    const R = Math.max(62, this.cell / 2);
    const s = this.drag.selected;
    if (s) { const t = this.sockets().find((x) => dist(p, this.c(x.x, x.y)) < R && s.sock !== x); if (t) { this.drag.selected = null; this.drop(s, this.c(t.x, t.y)); return true; } }
    if (this.drag.down(p)) { if (this.drag.item) this.retrace(true); return true; }
    let best: Item | null = null, bd = R;
    for (const it of this.L.items) { const d = dist(p, this.c(it.x, it.y)); if (d < bd) { bd = d; best = it; } }
    if (best) {
      const q = this.c(best.x, best.y);
      if (this.rot.has(best)) { this.rot.set(best, this.rot.get(best)! ^ 1); this.spin.set(best, 1); this.ctx.sfx.click(); this.ctx.fx.sparks(q.x, q.y, 8, C.white); this.retrace(); return true; }
      if (best.t === 'wall') this.ctx.sfx.bump(0.7); else this.ctx.sfx.popS();
      this.ctx.fx.sparks(q.x, q.y, 5); return true;
    }
    this.ctx.sfx.tap(); this.ctx.fx.puff(p.x, p.y, 2, 'rgba(255,255,255,.4)'); return true;
  }
  move(p: Pt) { const was = this.drag.active; this.drag.move(p); if (!was && this.drag.active) this.retrace(); }
  up(p: Pt) { this.drag.up(p); this.retrace(); }

  hint(): Gesture | null {
    if (this.done) return null;
    const solAt = (it: Item) => this.L.solution.find((s) => s.x === it.x && s.y === it.y);
    for (const s of this.sockets()) {
      const want = solAt(s); if (!want) continue;
      const m = this.tray.find((q) => q.sock === s);
      if (!m) {
        const free = this.tray.find((q) => !q.sock) ?? this.tray.find((q) => q.sock && !solAt(q.sock));
        if (free) return { kind: 'drag', path: [{ ...this.pos(free) }, this.c(s.x, s.y)] };
      }
    }
    for (const [it, o] of this.rot) if (o !== solAt(it)!.o) return { kind: 'tap', at: this.c(it.x, it.y) };
    for (const m of this.tray) if (m.sock && solAt(m.sock) && m.o !== solAt(m.sock)!.o) return { kind: 'tap', at: this.pos(m) };
    for (const m of this.tray) if (m.sock && !solAt(m.sock)) return { kind: 'drag', path: [{ ...this.pos(m) }, { ...m.home }] };
    return null;
  }

  draw(g: G, v: View) {
    const bg = ['#2b2350', '#1f2f52', '#3a2450', '#1d3b48'][(this.level.n + this.level.tier) % 4];
    g.fillStyle = bg; g.fillRect(v.x, v.y, v.w, v.h);
    for (const [x, y, s] of this.stars) { g.globalAlpha = 0.25 + 0.2 * Math.sin(this.t * 2 + x); circle(g, x, y, s, C.cream, 0); } g.globalAlpha = 1;
    const cs = this.cell, L = this.L;
    box(g, this.ox - 14, this.oy - 14, L.cols * cs + 28, L.rows * cs + 28, 30, C.woodD, 6);
    for (let y = 0; y < L.rows; y++) for (let x = 0; x < L.cols; x++) { rr(g, this.ox + x * cs + 2, this.oy + y * cs + 2, cs - 4, cs - 4, 14); g.fillStyle = (x + y) % 2 ? '#40376b' : '#483f76'; g.fill(); }
    const k = cs / 130;
    for (const it of L.items) if (it.t === 'socket') { const p = this.c(it.x, it.y), want = this.drag.item ?? this.drag.selected; at(g, p.x, p.y, () => drawSocket(g, this.t, !!want), 0, k); }
    this.beams(g);
    for (const it of L.items) {
      const p = this.c(it.x, it.y), key = it.y * L.cols + it.x;
      at(g, p.x, p.y, () => {
        if (it.t === 'mirror' || it.t === 'splitter') {
          const spin = this.spin.get(it) ?? 0; drawMirror(g, this.rot.get(it)!, spin, it.t === 'splitter', this.tr.hit.has(key));
        } else if (it.t === 'wall') drawWall(g, (it.x + it.y * 3) % 3);
        else if (it.t === 'torch') drawTorch(g, it.d!, it.color!, this.t);
        else if (it.t === 'gem') drawGem(g, this.lit.has(key), this.t);
        else if (it.t === 'filter') drawFilter(g, it.color!, this.tr.hit.has(key));
        else if (it.t === 'prism') drawPrism(g, this.tr.hit.has(key), this.t);
        else if (it.t === 'target') drawTarget(g, it.look!, this.lit.has(key), it.color ?? 0, this.tr.got.get(key) ?? 0, this.t);
      }, 0, k);
    }
    if (L.tray) { box(g, 1015, 455 - L.tray * 70 - 20, 134, L.tray * 140 + 40, 30, C.paper, 6); for (const m of this.tray) { rr(g, m.home.x - 56, m.home.y - 56, 112, 112, 20); g.fillStyle = 'rgba(29,58,69,.12)'; g.fill(); } }
    const top = this.drag.active ? this.drag.item : null;
    for (const m of this.tray) {
      if (m === top) continue;
      const p = this.pos(m), sel = this.drag.selected === m;
      if (sel) { glow(g, p.x, p.y, 90); circle(g, p.x, p.y, 58 + Math.sin(this.t * 8) * 4, null, 6, C.orange); }
      at(g, p.x, p.y, () => { box(g, -46, -46, 92, 92, 22, m.sock ? 'rgba(143,214,191,.35)' : C.mint, 4); at(g, 0, 0, () => drawMirror(g, m.o, m.spin, false, false), 0, 0.82); }, 0, m.sock ? k : 0.95);
    }
    if (top) { const p = this.drag.posOf(top); g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(p.x, p.y + 62, 44, 11, 0, 0, 7); g.fill(); at(g, p.x, p.y, () => { box(g, -46, -46, 92, 92, 22, C.mint, 4); at(g, 0, 0, () => drawMirror(g, top.o, 0, false, false), 0, 0.82); }, 0, 1.15); }
    if (this.done) for (const it of L.items) if (it.t === 'target') { const p = this.c(it.x, it.y); for (let i = 0; i < 5; i++) { const a = this.t * 3 + (i * Math.PI * 2) / 5, q = 40 + pop(this.done) * 30; star(g, p.x + Math.cos(a) * q, p.y + Math.sin(a) * q, 8, C.glow, 2); } }
  }
  private beams(g: G) {
    const cs = this.cell;
    g.lineCap = 'round';
    for (const s of this.tr.segs) {
      const a = this.c(s.x0, s.y0), b = this.c(s.x1, s.y1), col = colorOf(s.color), pts = [a.x, a.y, b.x, b.y];
      g.globalAlpha = 0.22; line(g, pts, col, cs * 0.3); g.globalAlpha = 0.5; line(g, pts, col, cs * 0.16); g.globalAlpha = 1; line(g, pts, col, cs * 0.07);
      line(g, pts, 'rgba(255,255,255,.75)', 3);
      const len = dist(a, b); if (!len) continue;
      const dx = (b.x - a.x) / len, dy = (b.y - a.y) / len;
      for (let d = (this.t * 130) % 46; d < len; d += 46) circle(g, a.x + dx * d, a.y + dy * d, 4.5, C.white, 0);
    }
  }
}

const INTRO = (l: LevelInfo) => {
  const L = build(l), has = (t: string) => L.items.some((i) => i.t === t);
  if (has('prism')) return 'Das Prisma macht aus weißem Licht bunte Strahlen. Bring jede Farbe zum passenden Zeichen.';
  if (L.items.filter((i) => i.t === 'torch').length > 1 && L.items.some((i) => i.t === 'target' && [3, 5, 6].includes(i.color!))) return 'Mische die Farben! Beide Strahlen müssen sich beim Ziel treffen.';
  if (has('filter')) return 'Das bunte Glas färbt dein Licht. Bring die richtige Farbe ans Ziel.';
  if (has('splitter')) return 'Der halbe Spiegel teilt das Licht. Bring beide Ziele zum Leuchten.';
  if (L.tray && has('gem')) return 'Setz die Spiegel ein und sammle alle Sterne mit dem Licht.';
  if (L.tray) return 'Zieh den Spiegel auf den leeren Platz und lenk das Licht zum Ziel.';
  if (has('gem')) return 'Sammle die Sterne ein und lass das Ziel leuchten.';
  return l.n === 1 ? 'Tipp auf den Spiegel, damit das Licht sein Ziel findet.' : 'Dreh die Spiegel, damit das Licht ankommt.';
};

const world: World = {
  id: 'light', title: 'Licht und Spiegel', color: '#b9a5dc', dark: C.purpleD,
  icon(g, x, y, s, t) {
    at(g, x, y, () => {
      circle(g, 0, 0, 48, '#2b2350', 4);
      const pts = [-22, 10, 20, 10, 20, -30];
      g.globalAlpha = 0.45; line(g, pts, C.glow, 16); g.globalAlpha = 1; line(g, pts, C.glow, 6);
      for (let i = 0; i < 3; i++) { const d = (t * 40 + i * 27) % 80; circle(g, d < 40 ? -20 + d : 20, d < 40 ? 10 : 10 - (d - 40), 3.5, C.white, 0); }
      at(g, -24, 10, () => drawTorch(g, 0, 7, t), 0, 0.36);
      at(g, 20, 10, () => drawMirror(g, 0, 0, false, true), 0, 0.42);
      star(g, 20, -30, 13 + Math.sin(t * 5) * 2, C.yellow, 3);
    }, 0, s / 100);
  },
  levels: makeLevels('light', [18, 22, 20]),
  intro: INTRO,
  create: (l, ctx) => new Light(l, ctx),
};
export default world;
