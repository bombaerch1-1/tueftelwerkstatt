import type { G, LevelInfo, Pt, Scene, Tier, View, World } from '../core/types';
import { C, at, bench, box, circle, num, robot, star } from '../core/art';
import { Btn } from '../core/ui';
import { sfx } from '../core/sfx';
import { say } from '../core/speech';
import { store } from '../core/store';
import { pop } from '../core/util';
import { nav } from './nav';

const PER = 15;
type Thumb = World & { thumb?(g: G, l: LevelInfo, x: number, y: number, s: number, done: boolean): void };
/** Levelauswahl. Nichts ist gesperrt; das nächste offene Level hüpft. */
export class LevelsScene implements Scene {
  private t = 0; private tier: Tier; private page = 0; private press: LevelInfo | null = null; private sx = 0; private btns: Btn[]; private prev: Btn; private nxt: Btn;
  constructor(private w: Thumb) {
    this.tier = store.profile?.tier ?? 1;
    const last = store.profile?.last[w.id]; const m = last && w.levels.find((l) => l.id === last); if (m) this.tier = m.tier;
    this.prev = new Btn(56, 460, 42, 'prev', C.cream, () => this.turn(-1)); this.nxt = new Btn(1144, 460, 42, 'next', C.cream, () => this.turn(1));
    this.btns = [new Btn(60, 60, 44, 'back', C.red, () => nav.home()), this.prev, this.nxt]; this.jump();
  }
  private get list() { return this.w.levels.filter((l) => l.tier === this.tier); }
  private get open() { return this.list.find((l) => !store.isDone(l.id)) ?? null; }
  private jump() { const o = this.open; this.page = o ? Math.floor((o.n - 1) / PER) : 0; this.t = 0; }
  private turn(d: number) { const m = Math.ceil(this.list.length / PER); this.page = Math.max(0, Math.min(m - 1, this.page + d)); this.t = 0.05; sfx.whoosh(); }
  private cell(i: number) { return { x: 216 + (i % 5) * 192, y: 262 + Math.floor(i / 5) * 184 }; }
  private shown() { return this.list.slice(this.page * PER, this.page * PER + PER); }
  update(dt: number) { this.t += dt; const m = Math.ceil(this.list.length / PER); this.prev.visible = this.page > 0; this.nxt.visible = this.page < m - 1; for (const b of this.btns) b.update(dt); }
  draw(g: G, v: View) {
    bench(g, v, this.w.color, 'rgba(255,255,255,.18)');
    this.w.icon(g, 1110, 72, 90, this.t);
    for (let k = 1; k <= 3; k++) {
      const x = 390 + (k - 1) * 210, on = this.tier === k, all = this.w.levels.filter((l) => l.tier === k), d = all.filter((l) => store.isDone(l.id)).length;
      box(g, x - 92, on ? 14 : 24, 184, on ? 122 : 104, 26, on ? C.cream : this.w.dark);
      robot(g, x - 36, on ? 122 : 116, 52 + k * 16, this.t + k, 0, [C.green, C.orange, C.red][k - 1]);
      g.beginPath(); g.arc(x + 42, 76, 25, 0, 7); g.lineWidth = 10; g.strokeStyle = 'rgba(29,58,69,.22)'; g.stroke();
      if (d) { g.beginPath(); g.arc(x + 42, 76, 25, -1.57, -1.57 + 6.283 * (d / all.length)); g.strokeStyle = C.green; g.stroke(); } star(g, x + 42, 77, 12, d === all.length && d ? C.yellow : C.cream, 3);
    }
    const o = this.open;
    this.shown().forEach((l, i) => {
      const c = this.cell(i), done = store.isDone(l.id), nx = l === o, k = pop((this.t - i * 0.02) / 0.3) * (this.press === l ? 0.92 : nx ? 1 + Math.sin(this.t * 5) * 0.045 : 1);
      at(g, c.x, c.y, () => {
        box(g, -80, -72, 160, 156, 30, this.w.dark); box(g, -80, -80, 160, 156, 30, done ? C.yellow : C.cream);
        if (this.w.thumb) this.w.thumb(g, l, 0, -4, 112, done); else num(g, l.n, 0, -4, 74, C.ink);
        if (done) star(g, 58, -62, 24, C.white, 4, 0.2); if (nx) { circle(g, 0, 78, 13, C.red, 4); }
      }, 0, Math.max(0.01, k));
    });
    for (const b of this.btns) b.draw(g);
    const m = Math.ceil(this.list.length / PER); if (m > 1) for (let i = 0; i < m; i++) circle(g, 600 + (i - (m - 1) / 2) * 34, 780, i === this.page ? 10 : 6, C.cream, 3);
  }
  down(p: Pt) {
    this.sx = p.x; for (const b of this.btns) if (b.down(p)) return true;
    if (p.y < 145) for (let k = 1; k <= 3; k++) if (Math.abs(p.x - (390 + (k - 1) * 210)) < 100) { this.tier = k as Tier; this.jump(); sfx.tap(); say(['Für kleine Tüftler', 'Für mittlere Tüftler', 'Für große Tüftler'][k - 1]); return true; }
    this.press = this.shown().find((_, i) => { const c = this.cell(i); return Math.abs(p.x - c.x) < 90 && Math.abs(p.y - c.y) < 88; }) ?? null; if (this.press) sfx.tap(); return true;
  }
  move(p: Pt) { if (Math.abs(p.x - this.sx) > 60) this.press = null; }
  up(p: Pt) {
    for (const b of this.btns) if (b.up(p)) return; const l = this.press; this.press = null;
    if (l) nav.play(this.w.id, l.id); else if (p.x - this.sx < -90 && this.nxt.visible) this.turn(1); else if (p.x - this.sx > 90 && this.prev.visible) this.turn(-1);
  }
}
