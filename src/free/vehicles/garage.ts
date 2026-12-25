import type { G, Pt, View } from '../../core/types';
import { C, at, bench, box, circle, gear, glow, hand, ink, line, poly, rr, star } from '../../core/art';
import { Btn, Drag } from '../../core/ui';
import { Fx } from '../../core/fx';
import { sfx } from '../../core/sfx';
import { say } from '../../core/speech';
import { ease, pop } from '../../core/util';
import { COLS, EXAMPLES, ROWS, bounds, cellAt, comps, copy, drawVehicle, freeSpot, inside, persist, settle, thumb, touches, type Cell, type Save } from './model';
import { CELL, PAINT, PARTS, paint, part, type Part } from './parts';
import { partSound } from './sounds';

const GX = 172, GY = 112, OX = GX + 45, OY = GY + 45, COLSN = 10, PER = 20, TY = 654, ROW = 92, TRASH = { x: 1098, y: 482 };
const TRACKS: Cell[] = [{ x: 0, y: 0, p: 'track' }, { x: 1, y: 0, p: 'track' }];
type Tok = { tray: Part } | { cell: Cell };
interface Anim { x: number; y: number; k: number; on: number }
const slotX = (i: number) => 177 + (i % COLSN) * 94, slotY = (i: number) => TY + Math.floor(i / COLSN) * ROW;
const TABS = ['Bausteine', 'Kabinen und Fahrer', 'Räder', 'Motoren', 'Lustige Sachen'];
const TCOL = [C.wood, C.mint, C.yellow, C.blue, C.pink];

export class Garage {
  private t = 0; private tab = 0; private page = [0, 0, 0, 0, 0]; private fx = new Fx(); private an = new WeakMap<Cell, Anim>(); private btns: Btn[]; private playB: Btn; private trashB: Btn; private drag: Drag<Tok>; private toks = new Map<string, Tok>();
  private press: Btn | null = null; private armed = 0; private hover: { x: number; y: number } | null = null; private idle = 0; private placed = 0; private back: { p: Part; x: number; y: number; tx: number; ty: number; t: number } | null = null; private tabJ = 0; private start = 0; private falls: { c: Cell; x: number; y: number; vy: number; vx: number; a: number }[] = [];
  constructor(private s: Save, exit: () => void, album: () => void, private play: () => void) {
    this.playB = new Btn(1098, 226, 82, 'play', C.green, () => this.launch()); this.playB.pulse = true;
    this.trashB = new Btn(TRASH.x, TRASH.y, 62, (g) => this.bin(g), C.metal, () => { this.armed = this.armed ? 0 : 7; if (this.armed) say('Was soll weg?'); });
    this.btns = [new Btn(60, 60, 44, 'back', C.red, exit), new Btn(1098, 62, 46, 'album', C.yellow, album), this.playB, this.trashB, new Btn(82, TY + 46, 48, 'prev', C.orange, () => this.turn(-1)), new Btn(1118, TY + 46, 48, 'next', C.orange, () => this.turn(1))];
    this.drag = new Drag<Tok>({ pick: (p) => this.pick(p), pos: (t) => this.pos(t), drop: (t, p) => this.drop(t, p), tap: (t) => this.tap(t) });
  }
  enter() { say('Erfinde ein Fahrzeug! Der grüne Knopf fährt los.'); }
  private get v() { return this.s.cur; }
  private list() { return PARTS.filter((p) => p.cat === this.tab); }
  private shown() { const o = this.page[this.tab] * PER; return this.list().slice(o, o + PER); }
  private turn(d: number) { const n = Math.ceil(this.list().length / PER); this.page[this.tab] = (this.page[this.tab] + d + n) % n; this.tabJ = 0; this.drag.selected = null; }
  private a(c: Cell): Anim { let a = this.an.get(c); if (!a) this.an.set(c, (a = { x: 0, y: 0, k: 1, on: 0 })); return a; }
  private tok(key: string, make: () => Tok) { let t = this.toks.get(key); if (!t) this.toks.set(key, (t = make())); return t; }
  private cellTok = new WeakMap<Cell, Tok>();
  private pos(t: Tok): Pt { if ('cell' in t) return { x: OX + t.cell.x * CELL, y: OY + t.cell.y * CELL }; const i = this.shown().indexOf(t.tray); return { x: slotX(i), y: slotY(i) }; }
  private grid(p: Pt, slop = 0) { const x = Math.round((p.x - OX) / CELL), y = Math.round((p.y - OY) / CELL); if (inside(x, y)) return { x, y }; const cx = Math.max(0, Math.min(COLS - 1, x)), cy = Math.max(0, Math.min(ROWS - 1, y)); return Math.hypot(p.x - (OX + cx * CELL), p.y - (OY + cy * CELL)) < 45 + slop ? { x: cx, y: cy } : null; }
  private pick(p: Pt): Tok | null {
    const sh = this.shown(); if (p.y > TY - 47) { const c = Math.round((p.x - slotX(0)) / 94), i = c + (p.y > TY + ROW / 2 ? COLSN : 0); if (c >= 0 && c < COLSN && sh[i]) return this.tok(sh[i].id, () => ({ tray: sh[i] })); }
    if (this.drag.selected) return null; const q = this.grid(p); if (!q) return null; let c = cellAt(this.v, q.x, q.y);
    if (!c) c = this.v.filter((k) => Math.hypot(OX + k.x * CELL - p.x, OY + k.y * CELL - p.y) < 62)[0]; // knapp daneben zählt auch
    if (!c) return null; let t = this.cellTok.get(c); if (!t) this.cellTok.set(c, (t = { cell: c })); return t;
  }
  private save() { persist(this.s); }
  private tap(t: Tok): boolean {
    if ('tray' in t) { say(t.tray.name); return false; }
    if (this.armed) { this.toss(t.cell); this.armed = 7; return true; }
    const c = t.cell, p = part(c.p), base = PAINT.findIndex((k) => k[0] === p.col); let n = c.c === undefined ? 0 : c.c + 1; if (n === base) n++; c.c = n >= PAINT.length ? undefined : n; if (c.c === undefined) delete c.c;
    const a = this.a(c); a.k = 0.75; a.on = 1.5; partSound(c.p); sfx.note(n % 9); const q = this.pos(t); this.fx.sparks(q.x, q.y, 10, paint(p, c.c)[0]); this.save(); return true;
  }
  private toss(c: Cell, x = OX + c.x * CELL, y = OY + c.y * CELL) { const i = this.v.indexOf(c); if (i >= 0) this.v.splice(i, 1); this.falls.push({ c, x, y, vy: -320, vx: (Math.random() - 0.5) * 260, a: 0 }); this.fx.puff(x, y, 7); sfx.popS(); this.save(); }
  private drop(t: Tok, p: Pt) {
    this.hover = null; this.idle = 0; const bin = Math.hypot(p.x - TRASH.x, p.y - TRASH.y) < 105, q = this.grid(p, 62);
    if ('cell' in t) {
      const c = t.cell; if (bin || !q) { this.toss(c, p.x, p.y); return; }
      const o = cellAt(this.v, q.x, q.y), a = this.a(c);
      if (o === c) { a.x = (p.x - OX) / CELL - c.x; a.y = (p.y - OY) / CELL - c.y; sfx.snap(); return; }
      if (o && this.seat(o, part(c.p))) { this.v.splice(this.v.indexOf(c), 1); this.done(o, p); return; }
      if (o) { const b = this.a(o); b.x = o.x - c.x; b.y = o.y - c.y; o.x = c.x; o.y = c.y; c.x = q.x; c.y = q.y; }
      else { const rest = this.v.filter((k) => k !== c), s = rest.length && !touches(rest, q.x, q.y) ? freeSpot(rest, q.x, q.y)! : q; c.x = s.x; c.y = s.y; }
      a.x = (p.x - OX) / CELL - c.x; a.y = (p.y - OY) / CELL - c.y; this.done(c, p); return;
    }
    if (!q) { if (!bin) sfx.nope(); this.back = { p: t.tray, x: p.x, y: p.y, tx: this.pos(t).x, ty: this.pos(t).y, t: 0 }; return; }
    const o = cellAt(this.v, q.x, q.y); if (o && this.seat(o, t.tray)) { this.done(o, p); return; }
    if (o) this.toss(o); const s = this.v.length && !touches(this.v, q.x, q.y) ? freeSpot(this.v, q.x, q.y) : q; if (!s) { sfx.nope(); return; }
    const c: Cell = { x: s.x, y: s.y, p: t.tray.id }; this.v.push(c); const a = this.a(c); a.x = (p.x - OX) / CELL - c.x; a.y = (p.y - OY) / CELL - c.y; a.k = 1.25; this.placed++; this.done(c, p);
  }
  /** Fahrer auf Kabine = steigt ein */
  private seat(o: Cell, p: Part) { if (p.kind !== 'driver' || part(o.p).kind !== 'cabin') return false; o.d = p.id; this.a(o).k = 0.8; this.a(o).on = 1.5; say(p.name + ' steigt ein!'); return true; }
  private done(c: Cell, _p: Pt) { const x = OX + c.x * CELL, y = OY + c.y * CELL; sfx.snap(); this.fx.sparks(x, y, 8, C.cream); this.a(c).on = Math.max(this.a(c).on, 0.6); this.save(); }
  private launch() {
    if (this.start) return; if (!this.v.length) { this.v.push(...copy(EXAMPLES[0].v)); this.v.forEach((c, i) => { this.a(c).k = 0.2; this.a(c).y = -1 - i * 0.2; }); }
    const old = this.v.map((c) => ({ c, x: c.x, y: c.y })), m = settle(this.v); for (const o of old) { const a = this.a(o.c); a.x += o.x - o.c.x; a.y += o.y - o.c.y; }
    this.save(); this.start = m ? 0.9 : 0.35; sfx.power(); if (m) sfx.boing();
  }
  down(p: Pt): boolean {
    this.idle = 0; if (this.start) return false;
    // ausgewähltes Teil + Mülleimer = weg damit
    for (const b of this.btns) if (b.down(p)) { this.press = b; this.drag.selected = null; return true; }
    if (p.x < 162) for (let i = 0; i < 5; i++) if (Math.abs(p.y - (166 + i * 92)) < 46) { this.tab = i; this.tabJ = 0; this.drag.selected = null; sfx.note(i); say(TABS[i]); return true; }
    if (this.drag.down(p)) return true; if (this.armed) { this.armed = 0; return true; }
    const q = this.grid(p); if (q) { this.fx.sparks(OX + q.x * CELL, OY + q.y * CELL, 5, C.white); sfx.click(); return true; } return false;
  }
  move(p: Pt) { this.idle = 0; this.drag.move(p); this.hover = this.drag.active ? this.grid(this.drag.at, 62) : null; }
  up(p: Pt) { if (this.press) { this.press.up(p); this.press = null; return; } this.drag.up(p); this.hover = null; }
  update(dt: number) {
    this.t += dt; this.idle += dt; this.tabJ += dt; this.fx.update(dt); for (const b of this.btns) b.update(dt); this.armed = Math.max(0, this.armed - dt);
    const k = Math.exp(-dt * 13); for (const c of this.v) { const a = this.a(c); a.x *= k; a.y *= k; a.k += (1 - a.k) * (1 - k); a.on = Math.max(0, a.on - dt); }
    for (const f of this.falls) { f.vy += 1500 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.vx * 0.02 * dt; } this.falls = this.falls.filter((f) => f.y < 950);
    if (this.back) { this.back.t += dt * 3.5; if (this.back.t >= 1) this.back = null; }
    if (this.start) { this.start -= dt; if (this.start <= 0) { this.start = 0; this.play(); } }
  }
  private bin(g: G) { const near = this.armed > 0 || (this.drag.active && Math.hypot(this.drag.at.x - TRASH.x, this.drag.at.y - TRASH.y) < 105); const w = this.armed ? Math.sin(this.t * 14) * 0.08 : 0; at(g, 0, 6, () => { poly(g, [-25, -16, 25, -16, 20, 32, -20, 32], C.cream, 5); for (const x of [-9, 0, 9]) line(g, [x, -6, x * 0.85, 22], C.ink, 4); at(g, -27, -20, () => { box(g, -3, -7, 60, 10, 4, C.red, 5); box(g, 18, -15, 18, 9, 3, C.red, 4); }, near ? -0.7 : 0); }, w); }
  private drawPart(g: G, p: Part, x: number, y: number, k: number, on = 0) { if (p.id === 'track') { at(g, x, y, () => { g.translate(-45, 0); drawVehicle(g, TRACKS, { t: this.t, spin: () => this.t }); }, 0, k * 0.62); return; } const [c, d] = paint(p); at(g, x, y, () => p.draw(g, { t: this.t, c, d, on, run: 0, spin: Math.sin(this.t) * 0.4, mood: 0 }), 0, k * (p.ts ?? 1)); }
  draw(g: G, v: View) {
    bench(g, v, C.paper); // Werkstattwand mit Werkzeug
    at(g, 330, 56, () => { line(g, [-90, -34, 560, -34], C.woodD, 8); wall(g, this.t); });
    // Hebebühne
    box(g, GX - 14, GY - 12, COLS * CELL + 28, ROWS * CELL + 24, 22, C.blueD, 6); rr(g, GX - 4, GY - 2, COLS * CELL + 8, ROWS * CELL + 4, 14); ink(g, C.blue, 0);
    const it = this.drag.item, dc = it && 'cell' in it && this.drag.active ? it.cell : null, sel = this.drag.selected, target = !!sel || this.drag.active;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (cellAt(this.v, x, y) && !(dc && dc.x === x && dc.y === y)) continue; const near = target && (this.v.length === 0 || touches(this.v, x, y)); rr(g, GX + x * CELL + 6, GY + y * CELL + 6, 78, 78, 12); ink(g, near ? 'rgba(255,255,255,.34)' : 'rgba(255,255,255,.11)', 0);
      line(g, [OX + x * CELL - 7, OY + y * CELL, OX + x * CELL + 7, OY + y * CELL], 'rgba(255,255,255,.4)', 4); line(g, [OX + x * CELL, OY + y * CELL - 7, OX + x * CELL, OY + y * CELL + 7], 'rgba(255,255,255,.4)', 4);
    }
    if (this.hover) { rr(g, GX + this.hover.x * CELL + 3, GY + this.hover.y * CELL + 3, 84, 84, 14); ink(g, 'rgba(255,243,168,.55)', 6, C.yellow); }
    this.trayDraw(g, v);
    const cs = comps(this.v), loose = new Set(cs.slice(1).flat());
    const rumble = this.start ? Math.sin(this.t * 60) * 0.015 : 0;
    at(g, OX, OY, () => drawVehicle(g, this.v, { t: this.t, hide: dc, run: this.start ? 1 : 0, mood: this.start ? 1 : 0, spin: () => (this.start ? this.t * 9 : 0), on: (c) => this.a(c).on, off: (i) => { const c = this.v[i], a = this.a(c), w = loose.has(c) || this.armed ? Math.sin(this.t * 13 + i * 2) * 0.035 : 0; return { x: a.x + w, y: a.y + rumble + (loose.has(c) ? Math.sin(this.t * 4 + i) * 0.04 : 0), k: a.k }; } }));
    for (const b of this.btns) b.draw(g);
    for (const f of this.falls) at(g, f.x, f.y, () => { const [c, d] = paint(part(f.c.p), f.c.c); part(f.c.p).draw(g, { t: this.t, c, d, on: 0, run: 0, spin: 0, mood: 0 }); }, f.a);
    if (this.back) { const q = ease(this.back.t); this.drawPart(g, this.back.p, this.back.x + (this.back.tx - this.back.x) * q, this.back.y + (this.back.ty - this.back.y) * q, 0.8); }
    if (it && this.drag.active) { const q = this.drag.at; g.save(); g.globalAlpha = 0.25; circle(g, q.x + 6, q.y + 14, 46, C.ink, 0); g.restore(); if ('tray' in it) this.drawPart(g, it.tray, q.x, q.y, 1.12); else at(g, q.x, q.y, () => drawVehicle(g, [{ ...it.cell, x: 0, y: 0 }], { t: this.t }), 0, 1.12); }
    this.fx.draw(g); if (this.idle > 5 && !this.placed && !this.start && !target) this.ghost(g);
  }
  private ghost(g: G) {
    const c = (this.idle - 5) % 6; if (c > 2.6) return; const p = this.shown()[0], q = freeSpot(this.v, 4, 1); if (!q) return; const k = ease(Math.max(0, Math.min(1, (c - 0.5) / 1.4))), x = slotX(0) + (OX + q.x * CELL - slotX(0)) * k, y = TY + (OY + q.y * CELL - TY) * k, a = Math.min(1, c * 4, (2.6 - c) * 4);
    g.save(); g.globalAlpha = a * 0.75; this.drawPart(g, p, x, y, 1); g.restore(); hand(g, x, y, c > 0.4 && c < 2, a);
  }
  private trayDraw(g: G, v: View) {
    const col = TCOL[this.tab]; for (let i = 0; i < 5; i++) { const y = 166 + i * 92, on = i === this.tab; box(g, v.x - 20, y - 41, 164 - v.x - (on ? -6 : 16), 82, 18, TCOL[i], 5); if (on) { rr(g, v.x - 14, y - 35, 176 - v.x - 20, 70, 14); ink(g, null, 5, C.white); } at(g, on ? 78 : 72, y, () => this.tabIcon(g, i), 0, on ? 0.86 + Math.sin(this.t * 4) * 0.03 : 0.74); }
    g.fillStyle = C.redD; g.fillRect(v.x, 590, v.w, v.y + v.h - 590); line(g, [v.x, 590, v.x + v.w, 590], C.ink, 6); g.fillStyle = C.red; g.fillRect(v.x, 593, v.w, 12); box(g, 124, 603, 952, 192, 22, col, 5);
    this.shown().forEach((p, i) => { const k = pop(this.tabJ / 0.28 - i * 0.05), sel = this.drag.selected, on = !!sel && 'tray' in sel && sel.tray === p; at(g, slotX(i), slotY(i), () => { if (on) glow(g, 0, 0, 78, '255,243,168', 1); box(g, -45, -43, 90, 86, 16, on ? C.glow : C.cream, on ? 6 : 4); this.drawPart(g, p, 0, 0, on ? 0.78 + Math.sin(this.t * 8) * 0.04 : 0.74); }, 0, Math.max(0.01, k)); });
    const n = Math.ceil(this.list().length / PER); for (const b of this.btns) if (b.icon === 'prev' || b.icon === 'next') b.visible = n > 1; for (let i = 0; n > 1 && i < n; i++) circle(g, 600 + (i - (n - 1) / 2) * 28, 786, i === this.page[this.tab] ? 9 : 6, i === this.page[this.tab] ? C.yellow : C.cream, 3);
  }
  private tabIcon(g: G, i: number) { const d = (id: string, x: number, y: number, k: number) => { const p = part(id), [c, e] = paint(p); at(g, x, y, () => p.draw(g, { t: this.t, c, d: e, on: 0, run: 0, spin: this.t * 0.6, mood: 0 }), 0, k); }; if (i === 0) { d('metal', -22, 16, 0.5); d('wood', 22, 16, 0.5); d('beam', 0, -24, 0.6); } else if (i === 1) d('carcab', 0, 0, 0.92); else if (i === 2) d('wbig', 0, 0, 0.85); else if (i === 3) d('gas', 0, 2, 0.95); else { d('disco', -20, -2, 0.72); d('horn', 24, 8, 0.6); } }
}
function wall(g: G, t: number) {
  const hang = (x: number, f: () => void, a = 0) => { circle(g, x, -34, 5, C.metal, 3); at(g, x, -34, f, a + Math.sin(t * 1.2 + x) * 0.04); };
  hang(-60, () => { line(g, [0, 4, 0, 54], C.ink, 15); line(g, [0, 4, 0, 54], C.wood, 7); box(g, -24, 46, 48, 22, 5, C.metal, 4.5); });
  hang(30, () => { line(g, [0, 4, 0, 30], C.ink, 9); box(g, -10, 2, 20, 30, 7, C.red, 4.5); line(g, [0, 34, 0, 70], C.ink, 10); line(g, [0, 34, 0, 68], C.metal, 4); });
  hang(118, () => { gear(g, 0, 32, 30, 9, t * 0.5, C.yellow, 4.5); }); hang(180, () => gear(g, 0, 26, 21, 7, -t * 0.65, C.mint, 4.5));
  hang(270, () => { box(g, -26, 6, 52, 13, 4, C.wood, 4.5); poly(g, [-20, 19, 20, 19, 0, 70], C.metal, 4.5); });
  hang(365, () => { circle(g, 0, 32, 30, C.dark, 5); circle(g, 0, 32, 15, C.red, 4); circle(g, 0, 32, 5, C.cream, 3); });
  hang(460, () => { g.beginPath(); g.ellipse(0, 32, 26, 28, 0, 0, 7); g.lineWidth = 15; g.strokeStyle = C.ink; g.stroke(); g.lineWidth = 7; g.strokeStyle = C.orange; g.stroke(); });
}

/** Garage mit 6 Stellplätzen und 8 Ideen zum Umbauen. */
export class Album {
  private t = 0; private tab = 0; private btns: Btn[]; private bin: Btn; private press: Btn | null = null; private hit = -1; private armed = 0; private fx = new Fx();
  constructor(private s: Save, back: () => void, private open: (slot: number, ex: number) => void) {
    this.bin = new Btn(1118, 690, 56, 'trash', C.metal, () => { this.armed = this.armed ? 0 : 7; if (this.armed) say('Welches Fahrzeug soll weg?'); });
    this.btns = [new Btn(60, 60, 44, 'back', C.red, back), new Btn(520, 62, 50, (g) => house(g), C.yellow, () => this.set(0)), new Btn(680, 62, 50, 'bulb', C.mint, () => this.set(1)), this.bin];
  }
  enter() { say('Welches Fahrzeug möchtest du?'); }
  private set(i: number) { this.tab = i; this.t = 0; this.armed = 0; this.bin.visible = !i; say(i ? 'Ideen zum Umbauen' : 'Deine Fahrzeuge'); }
  private rect(i: number) { return this.tab ? { x: 38 + (i % 4) * 284, y: 142 + Math.floor(i / 4) * 316, w: 270, h: 300 } : { x: 40 + (i % 3) * 336, y: 142 + Math.floor(i / 3) * 316, w: 322, h: 300 }; }
  private find(p: Pt) { for (let i = 0; i < (this.tab ? 8 : 6); i++) { const r = this.rect(i); if (p.x > r.x - 6 && p.x < r.x + r.w + 6 && p.y > r.y - 6 && p.y < r.y + r.h + 6) return i; } return -1; }
  down(p: Pt): boolean { for (const b of this.btns) if (b.down(p)) { this.press = b; return true; } this.hit = this.find(p); if (this.hit >= 0) sfx.tap(); else this.armed = 0; return this.hit >= 0; }
  move() { /* nichts */ }
  up(p: Pt) {
    if (this.press) { this.press.up(p); this.press = null; return; } const i = this.hit; this.hit = -1; if (i < 0) return; const r = this.rect(i); if (p.x < r.x - 50 || p.x > r.x + r.w + 50 || p.y < r.y - 50 || p.y > r.y + r.h + 50) return;
    if (this.tab) { say(EXAMPLES[i].name); this.open(-1, i); return; }
    if (this.armed) { if (this.s.slots[i]) { this.s.slots[i] = null; if (this.s.sel === i) this.s.cur = []; else if (this.s.sel < 0) this.s.sel = i; persist(this.s); this.fx.puff(r.x + r.w / 2, r.y + 170, 20); sfx.popS(); this.armed = 0; } else sfx.nope(); return; }
    this.open(i, -1);
  }
  update(dt: number) { this.t += dt; this.armed = Math.max(0, this.armed - dt); this.fx.update(dt); for (const b of this.btns) b.update(dt); }
  draw(g: G, v: View) {
    bench(g, v, this.tab ? C.mint : C.paper); circle(g, this.tab ? 680 : 520, 62, 60, C.white, 5);
    for (let i = 0; i < (this.tab ? 8 : 6); i++) {
      const r = this.rect(i), k = pop(this.t / 0.35 - i * 0.07) * (this.hit === i ? 0.95 : 1), car = this.tab ? EXAMPLES[i].v : this.s.slots[i], cur = !this.tab && this.s.sel === i, w = this.armed && car && !this.tab ? Math.sin(this.t * 16 + i) * 0.02 : 0;
      at(g, r.x + r.w / 2, r.y + r.h / 2, () => {
        const x = -r.w / 2, y = -r.h / 2, c = [C.red, C.blue, C.green, C.yellow, C.purple, C.orange, C.pink, C.dark][i];
        box(g, x, y, r.w, r.h, 22, cur ? C.glow : C.cream, cur ? 9 : 5); rr(g, x + 5, y + 5, r.w - 10, 40, 16); ink(g, c, 0); for (let q = x + 24; q < x + r.w - 30; q += 40) line(g, [q, y + 38, q + 14, y + 12], 'rgba(255,255,255,.4)', 9); line(g, [x + 4, y + 47, x + r.w - 4, y + 47], C.ink, 5);
        rr(g, x + 5, y + r.h - 46, r.w - 10, 41, 16); ink(g, C.metal, 0); line(g, [x + 4, y + r.h - 46, x + r.w - 4, y + r.h - 46], C.ink, 5);
        if (car?.length) { bounds(car); thumb(g, car, 0, y + r.h - 44, r.w - 40, r.h - 118, this.t + i, this.hit === i ? 1 : 0); }
        else { circle(g, 0, 4, 48, 'rgba(92,179,119,.25)', 5, C.greenD); line(g, [-22, 4, 22, 4], C.greenD, 13); line(g, [0, -18, 0, 26], C.greenD, 13); }
        if (cur) star(g, x + r.w - 32, y + 30, 22, C.yellow, 5);
      }, w, Math.max(0.01, k));
    }
    for (const b of this.btns) if (b !== this.bin || !this.tab) b.draw(g); if (this.armed) { const a = this.t * 8; circle(g, 1118, 690, 68 + Math.sin(a) * 4, null, 6, C.red); } this.fx.draw(g);
  }
}
const house = (g: G) => { poly(g, [-30, -8, 0, -30, 30, -8, 30, 26, -30, 26], C.cream, 5); box(g, -20, -2, 40, 28, 2, C.red, 4); for (const y of [7, 16]) line(g, [-16, y, 16, y], C.cream, 3); };
