import type { G, Gesture, Pt, Puzzle, PuzzleCtx, Tier, View } from '../core/types';
import { C, at, circle, robot } from '../core/art';
import { Btn, Drag } from '../core/ui';
import { rng } from '../core/util';
import { drawInst, drawRoom, drawScene, trayBox } from './board';
import { FAMILY, PARTS } from './parts';
import { FLOOR, Inst, Sim, inst, type Placed } from './sim';

/** f = fest eingebaut, s = Lösung (liegt anfangs in der Ablage), x = überzählige Teile, o = zusätzliche leere Plätze */
export interface MachineLevel { f: Placed[]; s: Placed[]; x?: string[]; o?: [number, number][]; say?: string }
interface Item { id: string; it: Inst; home: number; spot: number; x: number; y: number; placed: boolean }
const TY = 728;
const WALLS = ['#bfe0dc', '#cfe3b8', '#f0d9ae', '#d8cfe8', '#c4dcef', '#f2cdbf'];

export class MachinePuzzle implements Puzzle {
  private t = 0; private fixed: Inst[]; private items: Item[]; private spots: Pt[]; private sim: Sim | null = null; private live: Inst[] = []; private wonT = 0; private sent = false;
  private drag: Drag<Item>; private btn: Btn; private wig = new Map<Inst, number>(); private wall: string; private oops = 0; private wasBtn = false;
  constructor(private l: MachineLevel, private tier: Tier, id: string, private ctx: PuzzleCtx) {
    const r = rng(id); this.wall = WALLS[r.int(0, WALLS.length - 1)];
    this.fixed = l.f.map(inst); this.spots = l.s.map((q) => ({ x: q[1], y: q[2] }));
    if (tier === 2) for (const o of l.o ?? []) this.spots.push({ x: o[0], y: o[1] });
    const ids = r.shuffle([...l.s.map((q) => (tier === 3 ? r.pick(FAMILY(q[0])) : q[0])), ...(l.x ?? [])]);
    this.items = ids.map((d, i) => ({ id: d, it: new Inst(PARTS[d], 0, 0), home: i, spot: -1, x: 0, y: 0, placed: false }));
    this.btn = new Btn(1100, 728, 54, 'play', C.green, () => (this.sim ? this.stop() : this.start()));
    this.drag = new Drag<Item>({
      pick: (p) => this.pick(p), pos: (q) => this.pos(q), drop: (q, p) => this.drop(q, p),
      tap: (q) => { if (this.tier === 3 && q.placed && PARTS[q.id].flip && PARTS[q.id].flip !== q.id) { q.id = PARTS[q.id].flip!; q.it = new Inst(PARTS[q.id], q.x, q.y); this.ctx.sfx.click(); this.ctx.fx.puff(q.x, q.y, 3); return true; } this.ctx.say(PARTS[q.id].name); return false; },
    });
  }
  private hx(i: number) { const n = this.items.length, w = Math.min(150, 960 / n); return 525 + (i - (n - 1) / 2) * w; }
  private k(q: Item) { const d = q.it.def; return d.tray ?? Math.min(1, 118 / d.w, 88 / d.h); }
  private pos(q: Item): Pt { return q.placed ? q : { x: this.hx(q.home), y: TY }; }
  private pick(p: Pt): Item | null {
    let best: Item | null = null, bd = 1e9;
    for (const q of this.items) { const c = this.pos(q), d = q.it.def, w = q.placed ? Math.max(55, d.w / 2 + 12) : 68, h = q.placed ? Math.max(50, d.h / 2 + 12) : 62, e = Math.hypot(p.x - c.x, p.y - c.y); if (Math.abs(p.x - c.x) < w && Math.abs(p.y - c.y) < h && e < bd) { best = q; bd = e; } }
    return best;
  }
  private drop(q: Item, p: Pt) {
    const back = () => { q.placed = false; q.spot = -1; };
    if (p.y > FLOOR + 5) { const was = q.placed; back(); if (was) this.ctx.sfx.popS(); return; }
    if (this.tier < 3) {
      let b = -1, bd = 125; this.spots.forEach((s, i) => { const d = Math.hypot(s.x - p.x, s.y - p.y); if (d < bd) { bd = d; b = i; } });
      if (b < 0) { back(); this.ctx.sfx.nope(); return; }
      for (const o of this.items) if (o !== q && o.placed && o.spot === b) { o.placed = false; o.spot = -1; }
      q.spot = b; q.x = this.spots[b].x; q.y = this.spots[b].y;
    } else {
      const d = q.it.def; let x = Math.round(p.x / 20) * 20, y = Math.round(p.y / 20) * 20;
      x = Math.max(40, Math.min(1160, x)); y = Math.max(130, Math.min(FLOOR - d.h / 2, y));
      // Unsichtbare Hilfe: in der Nähe der Musterlösung sanft hineinziehen
      for (const s of this.l.s) if (FAMILY(s[0]).includes(q.id) && Math.hypot(s[1] - p.x, s[2] - p.y) < 45) { x = s[1]; y = s[2]; }
      const near = this.l.s.some((s) => s[1] === x && s[2] === y);
      const hit = !near && [...this.fixed, ...this.items.filter((o) => o !== q && o.placed).map((o) => o.it)].some((o) => !(d.thin && o.def.thin) && Math.abs(o.x - x) < (o.def.w + d.w) * 0.36 && Math.abs(o.y - y) < (o.def.h + d.h) * 0.36);
      if (hit) { this.ctx.sfx.nope(); if (!q.placed) back(); return; }
      q.x = x; q.y = y;
    }
    q.placed = true; q.it = new Inst(PARTS[q.id], q.x, q.y); this.ctx.sfx.snap(); this.ctx.fx.puff(q.x, q.y, 5);
  }
  private start() {
    this.drag.selected = null; this.live = [...this.l.f.map(inst), ...this.items.filter((q) => q.placed).map((q) => new Inst(PARTS[q.id], q.x, q.y))];
    this.sim = new Sim(this.live, this.ctx.sfx, this.ctx.fx); this.wonT = 0; this.btn.icon = 'stop'; this.btn.color = C.red;
  }
  private stop() { this.sim = null; this.btn.icon = 'play'; this.btn.color = C.green; }
  update(dt: number) {
    this.t += dt; this.btn.update(dt); this.oops = Math.max(0, this.oops - dt); for (const [k, v] of this.wig) if (v > 0) this.wig.set(k, v - dt);
    this.btn.pulse = !this.sim && this.items.filter((q) => q.placed).length >= this.l.s.length;
    const s = this.sim; if (!s) return; s.update(dt);
    if (s.won) { this.wonT += dt; if (this.wonT > 1 && !this.sent) { this.sent = true; this.ctx.win(); } }
    else if (s.over) { this.stop(); this.oops = 1.6; this.ctx.sfx.nope(); this.ctx.say('Fast! Probier es noch mal.'); }
  }
  draw(g: G, v: View) {
    drawRoom(g, v, this.wall);
    if (!this.sim) {
      this.spots.forEach((p, i) => {
        if (this.items.some((q) => q.placed && q.spot === i && this.drag.item !== q)) return;
        const act = this.drag.item || this.drag.selected, k = act ? 1 + Math.sin(this.t * 7) * 0.06 : 1;
        if (this.tier === 1) { g.globalAlpha = 0.3; at(g, p.x, p.y, () => { const d = PARTS[this.l.s[i][0]]; d.draw(g, new Inst(d, 0, 0), 0); }); g.globalAlpha = 1; }
        if (this.tier < 3) { g.setLineDash([12, 14]); circle(g, p.x, p.y, 58 * k, act ? 'rgba(255,255,255,.45)' : 'rgba(255,255,255,.2)', 5, act ? C.redD : C.ink); g.setLineDash([]); }
      });
      const parts = [...this.fixed, ...this.items.filter((q) => q.placed).map((q) => q.it)], act = this.drag.active ? this.drag.item : null;
      drawScene(g, parts, null, this.t, act?.it ?? null);
      for (const [k, w] of this.wig) if (w > 0) circle(g, k.x, k.y, 60 + (0.4 - w) * 60, null, 5, `rgba(255,255,255,${w * 2})`);
    } else drawScene(g, this.live, this.sim, this.t);
    trayBox(g, 30, 672, 990, 114);
    if (!this.items.some((q) => !q.placed) || this.oops > 0) robot(g, 90, 782, 104, this.t, this.oops > 0 ? 2 : 0);
    for (const q of this.items) if (!q.placed && this.drag.item !== q) {
      const p = this.pos(q); if (this.drag.selected === q) circle(g, p.x, p.y, 54, 'rgba(245,184,46,.55)', 0);
      g.globalAlpha = this.sim ? 0.45 : 1; drawInst(g, q.it, this.t, p.x, p.y + (this.sim ? 0 : Math.sin(this.t * 2.5 + q.home) * 2), this.k(q)); g.globalAlpha = 1;
    }
    const sel = this.drag.selected; if (sel?.placed && !this.sim) circle(g, sel.x, sel.y, 66 + Math.sin(this.t * 7) * 4, null, 6, C.yellow);
    this.btn.draw(g);
    const a = this.drag.item; if (a) { const p = this.drag.posOf(a), up = this.drag.active; drawInst(g, a.it, this.t, p.x, p.y, up || a.placed ? 1 : this.k(a) * 1.1); }
  }
  down(p: Pt) {
    this.wasBtn = this.btn.down(p); if (this.wasBtn) return true;
    if (this.sim) return false;
    if (this.drag.down(p)) return true;
    const f = this.fixed.find((q) => Math.abs(p.x - q.x) < q.def.w / 2 + 10 && Math.abs(p.y - q.y) < q.def.h / 2 + 10);
    if (f) { this.wig.set(f, 0.4); this.ctx.sfx.tap(); this.ctx.say(f.def.name); return true; } return false;
  }
  move(p: Pt) { if (!this.wasBtn) this.drag.move(p); }
  up(p: Pt) { if (this.wasBtn) { this.wasBtn = false; this.btn.up(p); } else this.drag.up(p); }
  hint(): Gesture | null {
    if (this.sim) return null;
    const used = new Set<Item>(), open: number[] = [];
    this.l.s.forEach((s, i) => { const q = this.items.find((o) => !used.has(o) && o.placed && o.x === s[1] && o.y === s[2] && (this.tier === 3 ? FAMILY(s[0]).includes(o.id) : o.id === s[0])); if (q) used.add(q); else open.push(i); });
    const bin = (q: Item): Gesture => ({ kind: 'drag', path: [{ x: q.x, y: q.y }, { x: this.hx(q.home), y: TY }] });
    if (!open.length || this.tier === 3) { const w = this.items.find((q) => q.placed && !used.has(q)); if (w) return bin(w); }
    for (const i of open) {
      const s = this.l.s[i], q = this.items.find((o) => !used.has(o) && (this.tier === 3 ? FAMILY(s[0]).includes(o.id) : o.id === s[0])); if (!q) continue;
      const f = this.pos(q); return { kind: 'drag', path: [{ x: f.x, y: f.y }, { x: s[1], y: s[2] }] };
    }
    if (this.tier === 3) for (const s of this.l.s) { const q = this.items.find((o) => o.placed && o.x === s[1] && o.y === s[2]); if (q && q.id !== s[0]) return { kind: 'tap', at: { x: q.x, y: q.y } }; }
    return { kind: 'tap', at: { x: this.btn.x, y: this.btn.y } };
  }
}
/** Gesprochene Aufgabe aus den Zielen des Levels ableiten. */
export function machineIntro(l: MachineLevel): string {
  if (l.say) return l.say;
  const T: Record<string, string> = { basket: 'Bring den Ball in den Korb!', bell: 'Lass die Glocke läuten!', star: 'Hol den Stern!', lamp: 'Bring die Lampe zum Leuchten!', rocket: 'Lass die Rakete starten!', radio: 'Mach das Radio an!', robo: 'Der Roboter möchte tanzen!', bucket: 'Fülle den Eimer mit Wasser!', flower: 'Gib der Blume Wasser!', fire: 'Lösche das Feuer!', cat: 'Weck die Katze auf!' };
  const g = [...new Set(l.f.map((p) => p[0]).filter((i) => T[i]))]; return g.map((i) => T[i]).slice(0, 2).join(' ');
}
