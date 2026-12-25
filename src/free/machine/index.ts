import type { G, Pt, Scene, View } from '../../core/types';
import type { FreeMode } from '../../registry';
import { C, at, box, circle, line } from '../../core/art';
import { Btn, Drag } from '../../core/ui';
import { Fx } from '../../core/fx';
import { sfx } from '../../core/sfx';
import { hush, say } from '../../core/speech';
import { store } from '../../core/store';
import { drawInst, drawRoom, drawScene, trayBox } from '../../machine/board';
import { PARTS, type Cat } from '../../machine/parts';
import { FLOOR, Inst, Sim, inst, type Placed } from '../../machine/sim';
import { EXAMPLES } from './examples';

const CATS: { c: Cat; show: string; say: string; col: string }[] = [
  { c: 'ball', show: 'rubber', say: 'Bälle und Sachen, die sich bewegen', col: '#f3b3a4' }, { c: 'bahn', show: 'rampR', say: 'Bahnen und Rampen', col: '#ecd0a0' },
  { c: 'luft', show: 'fanR', say: 'Wind, Magnete und Kanonen', col: '#bfe4f2' }, { c: 'wasser', show: 'tap', say: 'Wasser', col: '#9fd0ea' },
  { c: 'strom', show: 'battery', say: 'Strom', col: '#f7dd8c' }, { c: 'ziel', show: 'rocket', say: 'Das kann etwas Tolles!', col: '#cdbbe6' },
];
// Gespiegelte Varianten entstehen durch Antippen und brauchen keinen eigenen Platz in der Ablage.
const HIDE = new Set(['rampL', 'rampR', 'steepL', 'curveL', 'beltL', 'trampR', 'trampL', 'pendL', 'fanU', 'fanL', 'efanU', 'efanL', 'cannonL']);
const EXTRA: Partial<Record<Cat, string[]>> = { wasser: ['duck', 'funnel', 'curveR'] };
const listOf = (c: Cat) => [...Object.values(PARTS).filter((p) => p.cat === c && (!HIDE.has(p.id) || p.id === 'rampR')).map((p) => p.id), ...(EXTRA[c] ?? [])];
const PER = 6, BENCHES = 8, MAX = 45;
interface Save { cur: number; b: Placed[][] }
type Tok = { it: Inst; tray: boolean };

/** Freie Werkstatt: endlos viele Teile, acht Werkbänke, die sich selbst speichern. */
class Workshop implements Scene {
  private t = 0; private fx = new Fx(); private parts: Tok[] = []; private sim: Sim | null = null; private live: Inst[] = []; private cat = 0; private page = 0; private save: Save; private gallery = false; private cheer = new Set<Inst>(); private extra = 0;
  private back: Btn; private play: Btn; private prev: Btn; private next: Btn; private album: Btn; private trash: Btn; private hold = -1; private hot: Btn | null = null; private drag: Drag<Tok>; private tray: Tok[] = [];
  constructor(private exit_: () => void) {
    const s = store.getSave<Save>('machine'); this.save = s && Array.isArray(s.b) ? s : { cur: EXAMPLES.length, b: [...EXAMPLES, [], [], []] }; this.load(this.save.cur);
    this.back = new Btn(60, 60, 44, 'back', C.red, () => (this.gallery ? (this.gallery = false) : this.exit_()));
    this.play = new Btn(1100, 728, 54, 'play', C.green, () => (this.sim ? this.stop() : this.start()));
    this.prev = new Btn(76, 728, 40, 'prev', C.yellow, () => { this.page--; this.fill(); }); this.next = new Btn(974, 728, 40, 'next', C.yellow, () => { this.page++; this.fill(); });
    this.album = new Btn(1036, 60, 40, 'album', C.blue, () => { this.stop(); this.gallery = true; say('Deine Werkbänke!'); }); this.trash = new Btn(1140, 60, 40, 'trash', C.metal, () => { /* nur halten */ });
    this.drag = new Drag<Tok>({
      pick: (p) => this.pick(p), pos: (k) => k.it,
      drop: (k, p) => this.drop(k, p),
      tap: (k) => {
        if (k.tray) { say(k.it.def.name); return false; }
        const f = k.it.def.flip; if (f && f !== k.it.def.id) { k.it = new Inst(PARTS[f], k.it.x, k.it.y); sfx.click(); this.fx.puff(k.it.x, k.it.y, 3); this.store(); return true; }
        say(k.it.def.name); return false;
      },
    });
    this.fill();
  }
  enter() { say('Bau, was du willst!'); }
  exit() { hush(); }
  private load(i: number) { this.save.cur = i; this.parts = (this.save.b[i] ?? []).filter((q) => PARTS[q[0]]).map((q) => ({ it: inst(q), tray: false })); }
  private store() { this.save.b[this.save.cur] = this.parts.map((k) => [k.it.def.id, k.it.x, k.it.y]); store.setSave('machine', this.save); }
  private fill() { const l = listOf(CATS[this.cat].c), m = Math.ceil(l.length / PER); this.page = Math.max(0, Math.min(m - 1, this.page)); this.prev.visible = this.page > 0; this.next.visible = this.page < m - 1; const s = l.slice(this.page * PER, this.page * PER + PER); this.tray = s.map((id, i) => ({ it: new Inst(PARTS[id], 525 + (i - (s.length - 1) / 2) * 134, 728), tray: true })); }
  private k(i: Inst) { return i.def.tray ?? Math.min(1, 108 / i.def.w, 86 / i.def.h); }
  private pick(p: Pt): Tok | null {
    if (p.y > FLOOR + 8) return this.tray.find((k) => Math.abs(p.x - k.it.x) < 66 && Math.abs(p.y - k.it.y) < 62) ?? null;
    let b: Tok | null = null, bd = 1e9; for (const k of this.parts) { const d = k.it.def, e = Math.hypot(p.x - k.it.x, p.y - k.it.y); if (Math.abs(p.x - k.it.x) < Math.max(50, d.w / 2 + 8) && Math.abs(p.y - k.it.y) < Math.max(48, d.h / 2 + 8) && e < bd) { b = k; bd = e; } } return b;
  }
  private drop(k: Tok, p: Pt) {
    if (p.y > FLOOR + 8) { if (!k.tray) { this.parts = this.parts.filter((q) => q !== k); sfx.popS(); this.store(); } return; }
    const d = k.it.def, x = Math.max(d.w / 2, Math.min(1200 - d.w / 2, Math.round(p.x / 10) * 10)), y = Math.max(125 + Math.min(40, d.h / 2), Math.min(FLOOR - d.h / 2, Math.round(p.y / 10) * 10));
    const bad = this.parts.some((o) => o !== k && !(d.thin && o.it.def.thin) && Math.abs(o.it.x - x) < (o.it.def.w + d.w) * 0.36 && Math.abs(o.it.y - y) < (o.it.def.h + d.h) * 0.34);
    if (bad || (k.tray && this.parts.length >= MAX)) { sfx.nope(); return; }
    const it = new Inst(d, x, y); if (k.tray) this.parts.push({ it, tray: false }); else k.it = it; sfx.snap(); this.fx.puff(x, y, 5); this.store();
  }
  private start() { if (!this.parts.length) { sfx.nope(); say('Zieh erst ein Teil auf die Wand!'); return; } this.drag.selected = null; this.cheer.clear(); this.extra = 0; this.live = this.parts.map((k) => new Inst(k.it.def, k.it.x, k.it.y)); this.sim = new Sim(this.live, sfx, this.fx); this.play.icon = 'stop'; this.play.color = C.red; }
  private stop() { this.sim = null; this.play.icon = 'play'; this.play.color = C.green; }
  update(dt: number) {
    this.t += dt; this.fx.update(dt); for (const b of [this.play, this.prev, this.next]) b.update(dt); this.play.pulse = !this.sim && this.parts.length > 2 && this.t % 12 > 9;
    if (this.hold >= 0) { this.hold += dt; if (this.hold > 1) { this.hold = -1; this.stop(); this.parts = []; this.store(); sfx.whoosh(); this.fx.puff(600, 400, 16); } }
    if (!this.sim) return; this.sim.update(dt); for (const p of this.live) if (p.done && !this.cheer.has(p)) { this.cheer.add(p); this.fx.confetti(p.x, p.y, 30); }
  }
  draw(g: G, v: View) {
    drawRoom(g, v, '#d5e5d0'); const act = this.drag.active ? this.drag.item : null;
    if (this.sim) drawScene(g, this.live, this.sim, this.t); else drawScene(g, this.parts.map((k) => k.it), null, this.t, act && !act.tray ? act.it : null);
    trayBox(g, 22, 672, 1006, 114);
    for (const k of this.tray) { if (this.drag.selected === k) circle(g, k.it.x, k.it.y, 54, 'rgba(245,184,46,.55)', 0); g.globalAlpha = this.sim ? 0.4 : 1; drawInst(g, k.it, this.t, k.it.x, k.it.y, this.k(k.it)); g.globalAlpha = 1; }
    CATS.forEach((c, i) => { const x = 178 + i * 134, on = i === this.cat; box(g, x - 58, on ? 6 : 14, 116, on ? 104 : 88, 24, on ? C.cream : c.col, on ? 6 : 4); const d = PARTS[c.show]; drawInst(g, new Inst(d, 0, 0), this.t, x, 58, Math.min(84 / d.w, 72 / d.h)); });
    const sel = this.drag.selected; if (sel && !sel.tray && !this.sim) circle(g, sel.it.x, sel.it.y, 62 + Math.sin(this.t * 7) * 4, null, 6, C.yellow);
    if (act) { const p = this.drag.posOf(act); drawInst(g, act.it, this.t, p.x, p.y); }
    for (const b of [this.album, this.trash, this.play, this.prev, this.next]) b.draw(g);
    if (this.hold > 0) { g.beginPath(); g.arc(1140, 60, 50, -1.57, -1.57 + this.hold * 6.283); g.lineWidth = 9; g.strokeStyle = C.red; g.stroke(); }
    if (this.gallery) {
      g.fillStyle = 'rgba(29,58,69,.6)'; g.fillRect(v.x, v.y, v.w, v.h);
      for (let i = 0; i < BENCHES; i++) { const c = this.card(i), b = this.save.b[i] ?? []; box(g, c.x - 128, c.y - 120, 256, 240, 26, i === this.save.cur ? C.yellow : C.cream); box(g, c.x - 114, c.y - 98, 228, 196, 14, '#d5e5d0', 4); g.save(); g.beginPath(); g.rect(c.x - 112, c.y - 96, 224, 192); g.clip(); at(g, c.x - 111, c.y - 32, () => { line(g, [0, FLOOR, 1200, FLOOR], C.ink, 12); for (const q of b) if (PARTS[q[0]]) drawInst(g, inst(q), this.t); }, 0, 0.185); g.restore(); if (!b.length) { line(g, [c.x - 24, c.y, c.x + 24, c.y], C.greenD, 12); line(g, [c.x, c.y - 24, c.x, c.y + 24], C.greenD, 12); } }
    }
    this.back.draw(g); this.fx.draw(g);
  }
  private card(i: number) { return { x: 162 + (i % 4) * 292, y: 270 + Math.floor(i / 4) * 280 }; }
  down(p: Pt) {
    if (this.back.down(p)) { this.hot = this.back; return true; }
    if (this.gallery) { for (let i = 0; i < BENCHES; i++) { const c = this.card(i); if (Math.abs(p.x - c.x) < 136 && Math.abs(p.y - c.y) < 130) { this.load(i); this.store(); this.gallery = false; sfx.good(); return true; } } return true; }
    for (const b of [this.album, this.trash, this.play, this.prev, this.next]) if (b.down(p)) { this.hot = b; if (b === this.trash) { this.hold = 0; say('Halte gedrückt, dann wird aufgeräumt.'); } return true; }
    if (p.y < 118) { const i = CATS.findIndex((_, j) => Math.abs(p.x - (178 + j * 134)) < 67); if (i >= 0) { this.stop(); this.cat = i; this.page = 0; this.fill(); this.drag.selected = null; sfx.tap(); say(CATS[i].say); return true; } }
    if (this.sim) {
      // Während die Maschine läuft: jeder Tipp lässt einen Ball fallen
      if (p.y < FLOOR - 30 && this.extra < 14) { this.extra++; const it = new Inst(PARTS[['rubber', 'wood', 'ping', 'steel'][this.extra % 4]], p.x, p.y); it.def.build!(this.sim, it); this.live.push(it); sfx.popS(); return true; }
      if (p.y > FLOOR) this.stop(); else return false;
    }
    return this.drag.down(p);
  }
  move(p: Pt) { if (!this.hot) this.drag.move(p); }
  up(p: Pt) { this.hold = -1; const h = this.hot; this.hot = null; if (h) h.up(p); else this.drag.up(p); }
}
const mode: FreeMode = {
  id: 'machine', title: 'Freie Werkstatt', color: '#f4c15d', dark: C.yellowD,
  icon(g, x, y, s, t) { at(g, x, y, () => { const q = new Inst(PARTS.bucket, 0, 0); at(g, -150, -10, () => PARTS.curveR.draw(g, q, t), 0, 0.8); at(g, -60, 40, () => PARTS.beltR.draw(g, q, t), 0, 0.8); at(g, -90 + ((t * 40) % 90), 4, () => PARTS.steel.draw(g, q, t), t * 2, 0.8); at(g, 60, 34, () => PARTS.windwheel.draw(g, q, t * 4), 0, 0.85); at(g, 160, 10, () => PARTS.rocket.draw(g, q, t), Math.sin(t * 2) * 0.05, 0.95); }, 0, s / 150); },
  open: (exit) => new Workshop(exit),
};
export default mode;
