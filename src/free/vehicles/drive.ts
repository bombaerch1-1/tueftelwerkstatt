import type { G, Pt, View } from '../../core/types';
import { C, at, circle, hand, ink, line, star } from '../../core/art';
import { Btn } from '../../core/ui';
import { Fx } from '../../core/fx';
import { sfx } from '../../core/sfx';
import { say } from '../../core/speech';
import { clamp, lerp } from '../../core/util';
import { backdrop, prop, scenery, terrain, themeIcon } from './land';
import { drawVehicle, type Cell, type Vehicle } from './model';
import { PAINT, paint, part } from './parts';
import { STEP, Sim, THEMES } from './sim';
import { drone, partSound } from './sounds';

const Z = 0.66;
export class Drive {
  sim: Sim; private t = 0; private fx = new Fx(); private acc = 0; private cam = { x: 0, y: 0, z: Z }; private btns: Btn[]; private goB: Btn; private backB: Btn; private actB: Btn;
  private held: Btn | null = null; private acts: Cell[]; private emit = 0; private joy = 0; private driven = 0; private idle = 0; private shot: { x: number; y: number; k: string; c: string; t: number }[] = [];
  private view: View = { x: 0, y: 0, w: 1200, h: 800 }; private wipe = 0; private got = 0;
  constructor(private v: Vehicle, theme: number, home: () => void, readonly leave: () => void, private onTheme: (i: number) => void) {
    this.sim = new Sim(v, theme); this.snap(); this.acts = v.filter((c) => part(c.p).act);
    const none = () => {}; this.goB = new Btn(1078, 678, 84, 'next', C.green, none); this.backB = new Btn(122, 678, 84, 'prev', C.orange, none); this.goB.pulse = true;
    this.actB = new Btn(600, 700, 72, (g) => this.actIcon(g), C.yellow, none);
    this.btns = [new Btn(176, 60, 46, (g) => wrench(g), C.blue, home)];
  }
  enter() { say('Drück auf den großen grünen Knopf!'); }
  private snap() { this.cam.x = this.sim.x + 2; this.cam.y = this.sim.y + this.sim.low - 1.6; this.cam.z = Z; }
  private actIcon(g: G) {
    const a = this.acts; if (!a.length) { line(g, [-16, 26, -26, 14, 26, 14, 16, 26], C.ink, 5); at(g, 0, -8 - Math.abs(Math.sin(this.t * 4)) * 10, () => star(g, 0, 0, 27, C.cream, 5)); return; }
    const c = a[Math.floor(this.t / 1.2) % a.length], p = part(c.p), [col, d] = paint(p, c.c); at(g, 0, 2, () => p.draw(g, { t: this.t, c: col, d, on: 0, run: 0, spin: 0, mood: 0 }), 0, 0.9);
  }
  private setTheme(i: number) { if (i === this.sim.theme) { sfx.good(); return; } this.onTheme(i); this.sim = new Sim(this.v, i); this.fx.ps = []; this.shot = []; this.snap(); this.wipe = 1; sfx.whoosh(); say(THEMES[i].name); }
  private themeX(i: number) { return 640 + i * 101; }
  private action() {
    const s = this.sim; s.trigger(); this.joy = 1.6; const done = new Set<string>(); for (const c of this.acts) if (!done.has(c.p) && done.size < 4) { done.add(c.p); partSound(c.p); } if (!done.size) sfx.boing();
    for (const c of this.acts) { const q = this.cell(c); if (c.p === 'confetti') this.fx.confetti(q.x + 40, q.y - 50, 40); if (c.p === 'horn') this.fx.sparks(q.x + 40, q.y, 6); if (c.p === 'flower') this.fx.sparks(q.x, q.y - 40, 8, C.pink); }
  }
  private cell(c: Cell) { const p = this.sim.at(c.x, c.y); return { x: p.x * 90, y: p.y * 90 }; }

  /** Finger auf der Bühne. Auch der zweite Finger darf (Gas halten + Stern drücken). */
  down(p: Pt): boolean {
    this.idle = 0; for (const b of this.btns) if (b.down(p)) return true;
    if (p.y < 125) for (let i = 0; i < 6; i++) if (Math.hypot(p.x - this.themeX(i), p.y - 60) < 50) { sfx.tap(); this.setTheme(i); return true; }
    if (this.actB.hit(p, 22)) { this.actB.pressed = true; this.action(); return true; }
    for (const b of [this.goB, this.backB]) if (b.hit(p, 34)) { this.held = b; b.pressed = true; this.sim.go = b === this.goB ? 1 : -1; this.goB.pulse = false; sfx.power(); return true; }
    const w = this.world(p), s = this.sim; if (Math.abs(w.x - s.x) < s.halfW + 0.8 && Math.abs(w.y - s.y) < 3.4) { this.action(); return true; }
    this.fx.sparks(w.x * 90, w.y * 90, 6, C.cream); sfx.click(); return false;
  }
  up(p: Pt) { for (const b of this.btns) b.up(p); this.actB.pressed = false; if (this.held) { this.held.pressed = false; this.held = null; } this.sim.go = 0; }
  /** Zweiter Finger: nur Aktion oder Gas, ohne das Loslassen des ersten zu stören */
  extraDown(p: Pt) { if (this.actB.hit(p, 22)) { this.actB.pressed = true; this.action(); } }
  extraUp() { this.actB.pressed = false; }
  private world(p: Pt) { return { x: (p.x - 600) / (90 * this.cam.z) + this.cam.x, y: (p.y - 430) / (90 * this.cam.z) + this.cam.y }; }

  update(dt: number) {
    this.t += dt; this.idle += dt; this.joy = Math.max(0, this.joy - dt); this.wipe = Math.max(0, this.wipe - dt * 2.5); if (this.sim.go) { this.driven += dt; this.idle = 0; }
    for (const b of [...this.btns, this.goB, this.backB, this.actB]) b.update(dt);
    if (Math.abs(dt - STEP) < 0.004) dt = STEP; this.acc = Math.min(0.07, this.acc + dt); while (this.acc >= STEP - 1e-6) { this.sim.step(); this.acc -= STEP; }
    const s = this.sim, c = this.cam, k = 1 - Math.exp(-dt * 5); c.x += (s.x + clamp(s.vx * 0.32, -2.6, 3) + 1.2 - c.x) * (1 - Math.exp(-dt * 4)) + 0; c.y += (s.y + s.low - 1.6 - c.y) * k; c.z += (Z - clamp((s.above() - 2) * 0.03, 0, 0.14) - c.z) * k * 0.5;
    if (Math.abs(s.x - c.x) > 7) c.x = s.x - Math.sign(s.x - c.x) * 7;
    this.events(); this.emitters(dt); this.fx.update(dt);
    for (const q of this.shot) { q.t += dt; q.y -= dt * (q.k === 'note' ? 90 : 55); q.x += Math.sin(q.t * 5 + q.y * 0.02) * 0.8; } this.shot = this.shot.filter((q) => q.t < 1.8);
    if (s.go && s.wheels.length) drone(this.v.find((c) => part(c.p).kind === 'engine')?.p, Math.min(1, Math.abs(s.vx) / 9));
  }
  private events() {
    for (const e of this.sim.events) {
      const x = e.x * 90, y = e.y * 90;
      if (e.k === 'star' || e.k === 'gear') { this.got++; sfx.note((this.got - 1) % 10); this.fx.sparks(x, y, 9, e.k === 'star' ? C.yellow : C.mint); if (this.got % 10 === 0) { this.fx.confetti(this.sim.x * 90, this.sim.y * 90 - 150, 80); sfx.win(); this.joy = 2; } }
      else if (e.k === 'splash') { sfx.splash(Math.min(1, e.v / 2)); this.fx.drops(x, y, e.v > 1 ? 14 : 4); }
      else if (e.k === 'land') { sfx.bump(Math.min(1, e.v / 2)); this.fx.puff(x, y, 7, 'rgba(255,244,220,.8)'); }
      else if (e.k === 'crash') { sfx.bump(0.9); this.fx.sparks(x, y, 5, C.cream); this.joy = 0.8; }
      else if (e.k === 'hop') { sfx.boing(); this.fx.puff(x, y, 4, 'rgba(255,244,220,.8)'); }
      else if (e.k === 'bounce') { sfx.boing(); this.fx.sparks(x, y - 40, 12, C.yellow); this.joy = 1.5; }
      else if (e.k === 'break') { sfx.popS(); this.fx.puff(x, y, 6, C.wood); this.fx.sparks(x, y, 8, C.yellow); }
      else if (e.k === 'rescue') { sfx.good(); say('Hoppla! Der Kran hilft dir.'); } else if (e.k === 'freed') sfx.snap();
    }
    this.sim.events.length = 0;
  }
  private emitters(dt: number) {
    this.emit += dt; if (this.emit < 0.07) return; this.emit = 0; const s = this.sim, on = s.act > 0, r = Math.random, W = this.fx;
    if (s.wheelDown && Math.abs(s.vx) > 3 && r() < 0.5 && s.wheels.length) { const w = s.wheels[Math.floor(r() * s.wheels.length)], q = w.b.getPosition(); W.puff(q.x * 90, (q.y + w.p.r!) * 90 - 4, 1, s.theme === 2 ? 'rgba(255,255,255,.95)' : s.theme === 3 ? 'rgba(185,199,207,.7)' : s.theme === 1 ? 'rgba(245,184,46,.5)' : 'rgba(255,244,220,.65)'); }
    for (const c of this.v) {
      const q = this.cell(c), fast = s.go !== 0;
      if (c.p === 'chimney' && (on || fast || r() < 0.25)) W.puff(q.x, q.y - 48, on ? 3 : 1, on ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.7)');
      if (c.p === 'steam' && (fast || r() < 0.15)) W.puff(q.x - 25, q.y - 48, 1); if (c.p === 'gas' && fast && r() < 0.5) W.puff(q.x - 46, q.y + 38, 1, 'rgba(131,153,165,.6)');
      if (c.p === 'rocket' && on) W.puff(q.x - 90, q.y, 2, 'rgba(255,244,220,.9)');
      if (c.p === 'water' && on) sfx.water(); if (c.p === 'water' && on) for (let i = 0; i < 3; i++) W.ps.length < 240 && W.ps.push({ x: q.x + 34, y: q.y - 22, vx: 560 + r() * 160 + s.vx * 90, vy: -260 - r() * 80, a: 0, va: 0, life: 0, max: 0.95, r: 11, c: i ? C.water : C.waterL, k: 'drop' });
      if (c.p === 'bubbles' && (on || r() < 0.12) && this.shot.length < 26) this.shot.push({ x: q.x + 12 + r() * 20, y: q.y - 34, k: 'bub', c: '', t: r() * 0.4 });
      if ((c.p === 'music' || c.p === 'disco' || c.p === 'horn') && on && r() < 0.35 && this.shot.length < 26) this.shot.push({ x: q.x + r() * 50 - 20, y: q.y - 40, k: 'note', c: PAINT[Math.floor(r() * 7)][0], t: 0 });
      if (c.p === 'drill' && on) W.sparks(q.x + 52, q.y, 2); if (part(c.p).kind === 'engine' && c.p === 'emotor' && fast && r() < 0.08) W.sparks(q.x, q.y - 40, 3, C.glow);
    }
    if (s.theme === 4 && r() < 0.3) this.shot.push({ x: (s.x + (r() - 0.5) * s.halfW) * 90, y: (s.y - 0.5) * 90, k: 'bub', c: '', t: 0.5 });
  }

  draw(g: G, v: View) {
    this.view = v; const s = this.sim, c = this.cam, z = c.z, x0 = c.x + (v.x - 600) / (90 * z), x1 = c.x + (v.x + v.w - 600) / (90 * z), yb = (c.y + (v.y + v.h - 430) / (90 * z)) * 90;
    backdrop(g, v, s.theme, c.x, c.y + 3, this.t);
    g.save(); g.translate(600, 430); g.scale(z, z); g.translate(-c.x * 90, -c.y * 90);
    scenery(g, s, x0, x1, this.t);
    for (const k of s.chunks.values()) if (k.live) for (const p of k.props) if (p.k === 'plank' || p.k === 'saw') prop(g, p, s.theme);
    // Schatten
    const gy = s.ground(s.x), q = clamp(1 - s.above() / 7, 0.2, 1); g.fillStyle = 'rgba(29,58,69,.18)'; g.beginPath(); g.ellipse(s.x * 90, gy * 90 + 7, s.halfW * 90 * q, 11 * q, s.slope(s.x), 0, 7); g.fill();
    const p = s.body.getPosition(); if (s.rescue) this.hook(g, p.x * 90, p.y * 90);
    at(g, p.x * 90, p.y * 90, () => { g.translate(-s.cx * 90, -s.cy * 90); drawVehicle(g, this.v, { t: this.t, run: s.rescue ? 0 : s.go, mood: this.joy > 0 ? 1 : 0, spin: (i) => s.spin(i), off: (i) => s.offset(i), on: (k) => (k.p === 'chute' ? Math.max(s.chute, s.act) : k.p === 'light' && s.theme === 3 ? 1 : s.act) }); }, s.angle);
    for (const k of s.chunks.values()) if (k.live) for (const o of k.props) if (o.k !== 'plank' && o.k !== 'saw') { const X = o.b.getPosition().x; if (X > x0 - 1 && X < x1 + 1) prop(g, o, s.theme); }
    terrain(g, s, x0, x1, yb, this.t);
    for (const b of this.shot) { g.globalAlpha = clamp((1.8 - b.t) * 2, 0, 1); if (b.k === 'bub') { circle(g, b.x, b.y, 9 + b.t * 9, 'rgba(191,228,242,.45)', 3, '#fff'); circle(g, b.x - 5, b.y - 5, 3, '#fff', 0); } else { line(g, [b.x, b.y, b.x, b.y - 32, b.x + 15, b.y - 26], C.ink, 5); g.beginPath(); g.ellipse(b.x - 7, b.y, 11, 8, -0.3, 0, 7); ink(g, b.c, 4); } } g.globalAlpha = 1;
    this.fx.draw(g); g.restore();
    if (s.theme === 2) { g.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 50; i++) { const X = v.x + (((i * 137.5 + Math.sin(this.t + i) * 30 - c.x * 60 * (0.6 + (i % 3) * 0.2)) % v.w) + v.w) % v.w, Y = v.y + ((i * 91.7 + this.t * (50 + (i % 4) * 18)) % v.h); g.beginPath(); g.arc(X, Y, 3 + (i % 3) * 1.5, 0, 7); g.fill(); } }
    if (s.theme === 4) { g.fillStyle = 'rgba(38,114,159,.14)'; g.fillRect(v.x, v.y, v.w, v.h); }
    if (this.wipe > 0) { g.globalAlpha = this.wipe; g.fillStyle = C.cream; g.fillRect(v.x, v.y, v.w, v.h); g.globalAlpha = 1; }
    // Bedienung
    for (const b of this.btns) b.draw(g); for (let i = 0; i < 6; i++) { const on = i === s.theme; if (on) circle(g, this.themeX(i), 60, 48, C.yellow, 5); themeIcon(g, i, this.themeX(i), 60, on ? 39 : 41, this.t); }
    const n = this.got % 10; for (let i = 0; i < 10; i++) star(g, 262 + i * 32, 60 + (i % 2) * 12, i < n ? 17 : 13, i < n ? C.yellow : 'rgba(255,255,255,.45)', i < n ? 4 : 2.5);
    this.backB.draw(g); this.goB.draw(g); this.actB.draw(g);
    if (this.driven < 0.5 && this.idle > 2.5) { const k = (this.t % 2) / 2; hand(g, 1078, 690, k > 0.3 && k < 0.85, 1); }
  }
  private hook(g: G, x: number, y: number) {
    const r = this.sim.rescue!, top = y - 1200, h = y - (this.sim.cy - Math.min(...this.v.map((c) => c.y)) + 0.6) * 90 - 75, d = r.t < 0.7 ? lerp(-700, 0, r.t / 0.7) : 0;
    line(g, [x, top, x, h + d], C.ink, 9); line(g, [x, top, x, h + d], C.yellow, 4); g.beginPath(); g.arc(x, h + d + 22, 22, -1.6, 2.7); g.lineWidth = 17; g.strokeStyle = C.ink; g.stroke(); g.lineWidth = 8; g.strokeStyle = C.red; g.stroke(); circle(g, x, h + d - 6, 15, C.yellow, 5);
    if (r.t > 0.6) { line(g, [x, h + 40, x - this.sim.halfW * 60, y], C.ink, 6); line(g, [x, h + 40, x + this.sim.halfW * 60, y], C.ink, 6); }
  }
}
export function wrench(g: G, k = 1) { at(g, 0, 0, () => { line(g, [0, -8, 0, 26], C.ink, 21); g.beginPath(); g.arc(0, -16, 17, -0.95, 4.09); g.lineTo(-7, -14); g.lineTo(7, -14); g.closePath(); ink(g, C.metal, 5); line(g, [0, -4, 0, 25], C.metal, 11); circle(g, 0, 24, 4, C.ink, 0); }, 0.7, k); }
