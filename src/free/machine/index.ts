import type { G, Pt, Scene, View } from '../../core/types';
import type { FreeMode } from '../../registry';
import { C, at, box, circle, line } from '../../core/art';
import { Btn, Drag } from '../../core/ui';
import { Fx } from '../../core/fx';
import { sfx } from '../../core/sfx';
import { hush, say } from '../../core/speech';
import { store } from '../../core/store';
import { cableAt, drawCable, drawInst, drawPorts, drawRoom, drawScene, trayBox } from '../../machine/board';
import { PARTS, type Cat } from '../../machine/parts';
import { FLOOR, Inst, Sim, inst, links, portAt, portsOf, type Placed, type Port, type Wire } from '../../machine/sim';
import { EXAMPLES, MORE, type Cable } from './examples';

const CATS: { c: Cat; show: string; say: string; col: string }[] = [
  { c: 'ball', show: 'rubber', say: 'Bälle und Sachen, die sich bewegen', col: '#f3b3a4' }, { c: 'bahn', show: 'rampR', say: 'Bahnen und Rampen', col: '#ecd0a0' },
  { c: 'luft', show: 'fanR', say: 'Wind, Magnete und Kanonen', col: '#bfe4f2' }, { c: 'wasser', show: 'tap', say: 'Wasser', col: '#9fd0ea' },
  { c: 'strom', show: 'battery', say: 'Strom! Zieh ein Kabel von Buchse zu Buchse.', col: '#f7dd8c' }, { c: 'ziel', show: 'rocket', say: 'Das kann etwas Tolles!', col: '#cdbbe6' },
];
// Gespiegelte Varianten entstehen durch Antippen und brauchen keinen eigenen Platz in der Ablage.
const HIDE = new Set(['rampL', 'rampR', 'steepL', 'curveL', 'beltL', 'trampR', 'trampL', 'pendL', 'fanU', 'fanL', 'efanU', 'efanL', 'cannonL', 'ebeltL', 'switch1', 'relayN', 'pipeH']);
const EXTRA: Partial<Record<Cat, string[]>> = { wasser: ['duck', 'funnel', 'curveR'] };
const listOf = (c: Cat) => [...Object.values(PARTS).filter((p) => p.cat === c && (!HIDE.has(p.id) || p.id === 'rampR')).map((p) => p.id), ...(EXTRA[c] ?? [])];
const PER = 18, BENCHES = 10, MAX = 60, STROM = 4;
/** Die Werkbank wird etwas verkleinert gezeigt: mehr Platz zum Bauen und zwei Reihen Teile darunter. */
const K = 0.84, OY = 12, WIDE = 1420, BAR = 576, wx = (x: number) => x / K, wy = (y: number) => (y - OY) / K, sx = (x: number) => x * K, sy = (y: number) => y * K + OY;
interface Save { cur: number; b: Placed[][]; w?: Cable[][] }
type Tok = { it: Inst; tray: boolean };
/** Kabel zwischen zwei Teilen; 'x'/'y' merkt sich ein abgezogenes automatisches Kabel (am Eingang / Steuereingang). */
type Cord = { a: Tok; b: Tok; p: Cable[2] };
type Plug = { k: Tok; p: Port };

/** Freie Werkstatt: endlos viele Teile, acht Werkbänke, die sich selbst speichern. */
class Workshop implements Scene {
  private t = 0; private fx = new Fx(); private parts: Tok[] = []; private sim: Sim | null = null; private live: Inst[] = []; private cat = 0; private page = 0; private save: Save; private gallery = false; private cheer = new Set<Inst>(); private extra = 0; private cords: Cord[] = []; private plug: Plug | null = null; private tip: Pt = { x: 0, y: 0 };
  private play: Btn; private prev: Btn; private next: Btn; private album: Btn; private trash: Btn; private hold = -1; private hot: Btn | null = null; private drag: Drag<Tok>; private tray: Tok[] = [];
  constructor(private exit_: () => void) {
    const s = store.getSave<Save>('machine'); this.save = s && Array.isArray(s.b) ? s : { cur: EXAMPLES.length, b: [...EXAMPLES, [], [], []] }; const o = this.save; o.w ??= []; while (o.b.length < 8) o.b.push([]); MORE.forEach((m, i) => { if (!o.b[8 + i]) { o.b[8 + i] = m.b; o.w![8 + i] = m.w; } }); this.load(o.cur);
    this.play = new Btn(1118, 690, 62, 'play', C.green, () => (this.sim ? this.stop() : this.start()));
    this.prev = new Btn(1076, 604, 26, 'prev', C.yellow, () => { this.page--; this.fill(); }); this.next = new Btn(1158, 604, 26, 'next', C.yellow, () => { this.page++; this.fill(); });
    this.album = new Btn(1036, 60, 40, 'album', C.blue, () => { this.stop(); this.gallery = true; say('Deine Werkbänke!'); }); this.trash = new Btn(1140, 60, 40, 'trash', C.metal, () => { /* nur halten */ });
    this.drag = new Drag<Tok>({
      pick: (p) => this.pick(p), pos: (k) => (k.tray ? k.it : { x: sx(k.it.x), y: sy(k.it.y) }),
      drop: (k, p) => this.drop(k, p),
      tap: (k) => {
        if (k.tray) { say(k.it.def.name); return false; }
        const f = k.it.def.flip; if (f && f !== k.it.def.id) { k.it = new Inst(PARTS[f], k.it.x, k.it.y); sfx.click(); this.fx.puff(sx(k.it.x), sy(k.it.y), 3); this.store(); return true; }
        say(k.it.def.name); return false;
      },
    });
    this.fill();
  }
  back() { return () => { if (this.gallery) this.gallery = false; else this.exit_(); }; }
  enter() { say('Bau, was du willst!'); }
  exit() { hush(); }
  private load(i: number) { this.save.cur = i; this.parts = (this.save.b[i] ?? []).filter((q) => PARTS[q[0]]).map((q) => ({ it: inst(q), tray: false })); const all = this.save.b[i] ?? [], at = (n: number) => { const q = all[n]; return q && PARTS[q[0]] ? this.parts[all.slice(0, n).filter((z) => PARTS[z[0]]).length] : undefined; }; this.cords = (this.save.w?.[i] ?? []).flatMap(([a, b, p]) => { const A = at(a), B = at(b); return A && B ? [{ a: A, b: B, p }] : []; }); }
  private store() { this.save.b[this.save.cur] = this.parts.map((k) => [k.it.def.id, k.it.x, k.it.y]); this.save.w![this.save.cur] = this.cords.map((c) => [this.parts.indexOf(c.a), this.parts.indexOf(c.b), c.p]); store.setSave('machine', this.save); }
  /** Alle Kabel: selbst gesteckte, dazu automatische für Teile ohne eigenes Kabel. */
  private wires(of: (k: Tok) => Inst = (k) => k.it): Wire[] { const map = (f: (c: Cord) => boolean): Wire[] => this.cords.filter(f).map((c) => [of(c.a), of(c.b), c.p === 'c' || c.p === 'y' ? 'c' : 'i']), cut = (c: Cord) => c.p === 'x' || c.p === 'y'; return links(this.parts.map(of), map((c) => !cut(c)), map(cut)); }
  private get wiring() { return this.cat === STROM && !this.sim; }
  private port(p: Pt): Plug | null { let b: Plug | null = null, d = 38; const q = { x: wx(p.x), y: wy(p.y) }; for (const k of this.parts) for (const o of portsOf(k.it.def)) { const z = portAt(k.it, o), e = Math.hypot(z.x - q.x, z.y - q.y); if (e < d) { d = e; b = { k, p: o }; } } return b; }
  /** Passende Gegenbuchse unter dem Finger – das ganze Gerät zählt als Ziel. */
  private mate(from: Plug, p: Pt): Plug | null {
    const q = { x: wx(p.x), y: wy(p.y) }; let b: Plug | null = null, d = 1e9;
    for (const k of this.parts) { if (k === from.k) continue; for (const o of portsOf(k.it.def)) { if ((from.p === 'o') === (o === 'o')) continue; const z = portAt(k.it, o), f = k.it.def, e = Math.hypot(z.x - q.x, z.y - q.y); if (e < d && (e < 60 || (Math.abs(q.x - k.it.x) < f.w / 2 + 16 && Math.abs(q.y - k.it.y) < f.h / 2 + 16))) { d = e; b = { k, p: o }; } } } return b;
  }
  private connect(p: Pt) {
    const f = this.plug!; this.plug = null; const m = this.mate(f, p); if (!m) { sfx.nope(); return; }
    const [o, i] = f.p === 'o' ? [f, m] : [m, f], port = i.p as 'i' | 'c'; this.cords = this.cords.filter((c) => !(c.a === o.k && c.b === i.k && (c.p === port || c.p === (port === 'c' ? 'y' : 'x')))); this.cords.push({ a: o.k, b: i.k, p: port }); sfx.snap(); this.fx.sparks(p.x, p.y, 10, C.yellow); this.store();
  }
  /** Kabel antippen zieht es ab. */
  private snip(p: Pt) {
    const q = { x: wx(p.x), y: wy(p.y) }; for (const [a, b, pt] of this.wires()) for (let u = 0.1; u < 0.95; u += 0.04) { const z = cableAt(portAt(a, 'o'), portAt(b, pt ?? 'i'), u); if (Math.hypot(z.x - q.x, z.y - q.y) > 24) continue;
      const A = this.parts.find((k) => k.it === a)!, B = this.parts.find((k) => k.it === b)!, i = this.cords.findIndex((c) => c.a === A && c.b === B && c.p === (pt ?? 'i')); if (i >= 0) this.cords.splice(i, 1); if (this.wires().some((w) => w[0] === a && w[1] === b && (w[2] ?? 'i') === (pt ?? 'i'))) this.cords.push({ a: A, b: B, p: pt === 'c' ? 'y' : 'x' }); sfx.popS(); this.fx.puff(p.x, p.y, 5); this.store(); return true; }
    return false;
  }
  private fill() { const l = listOf(CATS[this.cat].c), m = Math.ceil(l.length / PER); this.page = Math.max(0, Math.min(m - 1, this.page)); this.prev.visible = this.page > 0; this.next.visible = this.page < m - 1; const s = l.slice(this.page * PER, this.page * PER + PER); const top = Math.ceil(s.length / 2), gap = Math.min(134, 1000 / top); this.tray = s.map((id, i) => ({ it: new Inst(PARTS[id], 525 + ((i % top) - (top - 1) / 2) * gap, i < top ? 634 : 736), tray: true })); this.gap = gap; }
  private gap = 134;
  private k(i: Inst) { return i.def.tray ?? Math.min(0.9, (this.gap - 22) / i.def.w, 82 / i.def.h); }
  private pick(p: Pt): Tok | null {
    if (p.y > BAR) return this.tray.find((k) => Math.abs(p.x - k.it.x) < this.gap / 2 && Math.abs(p.y - k.it.y) < 51) ?? null; p = { x: wx(p.x), y: wy(p.y) };
    let b: Tok | null = null, bd = 1e9; for (const k of this.parts) { const d = k.it.def, e = Math.hypot(p.x - k.it.x, p.y - k.it.y); if (Math.abs(p.x - k.it.x) < Math.max(50, d.w / 2 + 8) && Math.abs(p.y - k.it.y) < Math.max(48, d.h / 2 + 8) && e < bd) { b = k; bd = e; } } return b;
  }
  private drop(k: Tok, p: Pt) {
    if (p.y > BAR + 6) { if (!k.tray) { this.parts = this.parts.filter((q) => q !== k); this.cords = this.cords.filter((c) => c.a !== k && c.b !== k); sfx.popS(); this.store(); } return; }
    const d = k.it.def, x = Math.max(d.w / 2, Math.min(WIDE - d.w / 2, Math.round(wx(p.x) / 10) * 10)), y = Math.max(130 + Math.min(40, d.h / 2), Math.min(FLOOR - d.h / 2, Math.round(wy(p.y) / 10) * 10));
    const bad = this.parts.some((o) => o !== k && !(d.thin && o.it.def.thin) && Math.abs(o.it.x - x) < (o.it.def.w + d.w) * 0.36 && Math.abs(o.it.y - y) < (o.it.def.h + d.h) * 0.34);
    if (bad || (k.tray && this.parts.length >= MAX)) { sfx.nope(); return; }
    const it = new Inst(d, x, y); if (k.tray) this.parts.push({ it, tray: false }); else k.it = it; sfx.snap(); this.fx.puff(sx(x), sy(y), 5); this.store();
  }
  private start() { if (!this.parts.length) { sfx.nope(); say('Zieh erst ein Teil auf die Wand!'); return; } this.drag.selected = null; this.cheer.clear(); this.extra = 0; this.live = this.parts.map((k) => new Inst(k.it.def, k.it.x, k.it.y)); this.sim = new Sim(this.live, sfx, this.stage, this.wires((k) => this.live[this.parts.indexOf(k)]), WIDE); this.play.icon = 'stop'; this.play.color = C.red; }
  /** Funken der Maschine entstehen in Werkbank-Koordinaten. */
  private stage = new Fx();
  private stop() { this.sim = null; this.play.icon = 'play'; this.play.color = C.green; }
  update(dt: number) {
    this.t += dt; this.fx.update(dt); this.stage.update(dt); for (const b of [this.play, this.prev, this.next]) b.update(dt); this.play.pulse = !this.sim && this.parts.length > 2 && this.t % 12 > 9;
    if (this.hold >= 0) { this.hold += dt; if (this.hold > 1) { this.hold = -1; this.stop(); this.parts = []; this.cords = []; this.store(); sfx.whoosh(); this.fx.puff(600, 400, 16); } }
    if (!this.sim) return; this.sim.update(dt); for (const p of this.live) if (p.done && !this.cheer.has(p)) { this.cheer.add(p); this.stage.confetti(p.x, p.y, 30); }
  }
  draw(g: G, v: View) {
    const act = this.drag.active ? this.drag.item : null; g.save(); g.translate(0, OY); g.scale(K, K); drawRoom(g, { x: wx(v.x), y: wy(v.y), w: v.w / K, h: v.h / K }, '#d5e5d0');
    if (this.sim) { drawScene(g, this.live, this.sim, this.t, null, undefined, this.sim.wires); if (this.t % 1.6 < 0.8) for (const p of this.live) if (p.def.touch) circle(g, p.x, p.y, 46 + (this.t % 0.8) * 26, null, 5, 'rgba(245,184,46,.7)'); }
    else {
      const its = this.parts.map((k) => k.it); drawScene(g, its, null, this.t, act && !act.tray ? act.it : null, undefined, act && !act.tray ? this.wires().filter((w) => w[0] !== act.it && w[1] !== act.it) : this.wires());
      if (this.wiring) { const f = this.plug; drawPorts(g, its.filter((i) => i !== act?.it), this.t, f ? (i, p) => i !== f.k.it && (p === 'o') !== (f.p === 'o') : undefined); if (f) { const m = this.mate(f, this.tip), from = portAt(f.k.it, f.p), to = m ? portAt(m.k.it, m.p) : { x: wx(this.tip.x), y: wy(this.tip.y) }; drawCable(g, from, to, false, this.t, f.p === 'c' || m?.p === 'c' ? C.blue : C.red, -20); circle(g, to.x, to.y, 15, C.yellow, 5); } }
    }
    const sel = this.drag.selected; if (sel && !sel.tray && !this.sim) circle(g, sel.it.x, sel.it.y, 72 + Math.sin(this.t * 7) * 4, null, 7, C.yellow);
    this.stage.draw(g); g.restore();
    trayBox(g, 18, BAR, 1014, 214);
    for (const k of this.tray) { if (this.drag.selected === k) circle(g, k.it.x, k.it.y, 50, 'rgba(245,184,46,.55)', 0); g.globalAlpha = this.sim ? 0.4 : 1; drawInst(g, k.it, this.t, k.it.x, k.it.y + (k.it.def.id === 'lift' ? 28 : 0), this.k(k.it)); g.globalAlpha = 1; }
    CATS.forEach((c, i) => { const x = 178 + i * 134, on = i === this.cat; box(g, x - 58, on ? 6 : 14, 116, on ? 104 : 88, 24, on ? C.cream : c.col, on ? 6 : 4); const d = PARTS[c.show]; drawInst(g, new Inst(d, 0, 0), this.t, x, 58, Math.min(84 / d.w, 72 / d.h)); });
    if (act) { const p = this.drag.posOf(act); drawInst(g, act.it, this.t, p.x, p.y, K); }
    for (const b of [this.album, this.trash, this.play, this.prev, this.next]) b.draw(g);
    if (this.hold > 0) { g.beginPath(); g.arc(1140, 60, 50, -1.57, -1.57 + this.hold * 6.283); g.lineWidth = 9; g.strokeStyle = C.red; g.stroke(); }
    if (this.gallery) {
      g.fillStyle = 'rgba(29,58,69,.6)'; g.fillRect(v.x, v.y, v.w, v.h);
      for (let i = 0; i < BENCHES; i++) { const c = this.card(i), b = this.save.b[i] ?? []; box(g, c.x - 108, c.y - 110, 216, 220, 26, i === this.save.cur ? C.yellow : C.cream); box(g, c.x - 96, c.y - 90, 192, 180, 14, '#d5e5d0', 4); g.save(); g.beginPath(); g.rect(c.x - 94, c.y - 88, 188, 176); g.clip(); { /* auf den Inhalt zoomen */ const l = b.filter((q) => PARTS[q[0]]), X = l.flatMap((q) => [q[1] - PARTS[q[0]].w / 2, q[1] + PARTS[q[0]].w / 2]), Y = l.map((q) => q[2] - PARTS[q[0]].h / 2), x0 = Math.min(560, ...X), x1 = Math.max(860, ...X), y0 = Math.min(520, ...Y), z = Math.min(180 / (x1 - x0), 158 / (FLOOR - y0), 0.42); at(g, c.x, c.y + 72, () => { g.translate(-(l.length ? (Math.min(...X) + Math.max(...X)) / 2 : 700), -FLOOR); g.fillStyle = C.wood; g.fillRect(-2000, FLOOR, 6000, 400); line(g, [-2000, FLOOR, 4000, FLOOR], C.ink, 9); for (const q of l) drawInst(g, inst(q), this.t, q[1], q[2] - PARTS[q[0]].h * 0.25, 1.5); }, 0, z); } g.restore(); if (!b.length) { line(g, [c.x - 24, c.y, c.x + 24, c.y], C.greenD, 12); line(g, [c.x, c.y - 24, c.x, c.y + 24], C.greenD, 12); } }
    }
    this.fx.draw(g);
  }
  private card(i: number) { return { x: 132 + (i % 5) * 234, y: 270 + Math.floor(i / 5) * 280 }; }
  down(p: Pt) {
    if (this.gallery) { for (let i = 0; i < BENCHES; i++) { const c = this.card(i); if (Math.abs(p.x - c.x) < 115 && Math.abs(p.y - c.y) < 130) { this.load(i); this.store(); this.gallery = false; sfx.good(); return true; } } return true; }
    for (const b of [this.album, this.trash, this.play, this.prev, this.next]) if (b.down(p)) { this.hot = b; if (b === this.trash) { this.hold = 0; say('Halte gedrückt, dann wird aufgeräumt.'); } return true; }
    if (p.y < 118) { const i = CATS.findIndex((_, j) => Math.abs(p.x - (178 + j * 134)) < 67); if (i >= 0) { this.stop(); this.cat = i; this.page = 0; this.fill(); this.drag.selected = null; sfx.tap(); say(CATS[i].say); return true; } }
    if (this.sim) {
      // Während die Maschine läuft: jeder Tipp lässt einen Ball fallen
      const q = { x: wx(p.x), y: wy(p.y) }, sw = p.y < BAR ? this.live.filter((l) => l.def.touch && Math.hypot(l.x - q.x, l.y - q.y) < 70).sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y))[0] : undefined; if (sw) { sw.def.touch!(this.sim, sw); return true; } // Schalter, Knopf und Hahn lassen sich bedienen
      if (q.y < FLOOR - 30 && this.extra < 14) { this.extra++; const it = new Inst(PARTS[['rubber', 'wood', 'ping', 'beach'][this.extra % 4]], q.x, q.y); it.def.build!(this.sim, it); this.live.push(it); sfx.popS(); return true; }
      if (p.y > BAR) this.stop(); else return false;
    }
    if (this.wiring && p.y < BAR && !this.drag.selected) { const q = this.port(p); if (q) { this.plug = q; this.tip = p; sfx.pick(); return true; } if (!this.pick(p) && this.snip(p)) return true; }
    return this.drag.down(p);
  }
  move(p: Pt) { if (this.plug) { this.tip = p; return; } if (!this.hot) this.drag.move(p); }
  up(p: Pt) { this.hold = -1; if (this.plug) { this.connect(p); return; } const h = this.hot; this.hot = null; if (h) h.up(p); else this.drag.up(p); }
}
const mode: FreeMode = {
  id: 'machine', title: 'Freie Werkstatt', color: '#f4c15d', dark: C.yellowD,
  icon(g, x, y, s, t) { at(g, x, y, () => { const q = new Inst(PARTS.bucket, 0, 0); at(g, -150, -10, () => PARTS.curveR.draw(g, q, t), 0, 0.8); at(g, -60, 40, () => PARTS.beltR.draw(g, q, t), 0, 0.8); at(g, -90 + ((t * 40) % 90), 4, () => PARTS.steel.draw(g, q, t), t * 2, 0.8); at(g, 60, 34, () => PARTS.windwheel.draw(g, q, t * 4), 0, 0.85); at(g, 160, 10, () => PARTS.rocket.draw(g, q, t), Math.sin(t * 2) * 0.05, 0.95); }, 0, s / 150); },
  open: (exit) => new Workshop(exit),
};
export default mode;
