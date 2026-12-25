import type { G, Gesture, LevelInfo, Pt, Puzzle, Scene, View, World } from '../core/types';
import { C, at, glow, hand, robot } from '../core/art';
import { Btn } from '../core/ui';
import { Fx } from '../core/fx';
import { sfx } from '../core/sfx';
import { hush, say } from '../core/speech';
import { store } from '../core/store';
import { ease, pop } from '../core/util';
import { nav } from './nav';

const CHEER = ['Super gemacht!', 'Toll getüftelt!', 'Geschafft!', 'Klasse!', 'Wow, das läuft!', 'Du bist ein echter Tüftler!', 'Prima!', 'Das hat geklappt!'];

/** Rahmen um jedes Rätsel: Zurück, Hilfe-Hand, Neustart, Jubel, Weiter. */
export class PlayScene implements Scene {
  private fx = new Fx(); private pz!: Puzzle; private t = 0; private won = 0; private idle = 0; private cur: Puzzle | Btn | null = null;
  private ghost: { g: Gesture; t: number } | null = null; private btns: Btn[]; private nextB: Btn; private bulbB: Btn; private autoHelp: boolean;
  constructor(private world: World, private level: LevelInfo) {
    this.bulbB = new Btn(1140, 60, 44, 'bulb', C.yellow, () => this.help());
    this.nextB = new Btn(780, 420, 92, 'next', C.green, () => this.goNext()); this.nextB.visible = false; this.nextB.pulse = true;
    this.btns = [new Btn(60, 60, 44, 'back', C.red, () => nav.levels(world.id)), this.bulbB, new Btn(1036, 60, 38, 'again', C.blue, () => this.restart())];
    this.autoHelp = level.tier === 1 && level.n <= 2 && !store.isDone(level.id);
    this.make();
  }
  private make() {
    this.pz?.exit?.(); this.ghost = null; this.won = 0; this.idle = 0; this.nextB.visible = false;
    this.pz = this.world.create(this.level, { win: () => this.win(), say, sfx, fx: this.fx });
  }
  enter() { say(this.world.intro(this.level)); }
  exit() { hush(); this.pz.exit?.(); }
  private restart() { this.make(); }
  private goNext() {
    const l = this.world.levels, i = l.findIndex((x) => x.id === this.level.id), n = l[i + 1];
    if (n) nav.play(this.world.id, n.id); else nav.levels(this.world.id);
  }
  private win() {
    if (this.won) return; this.won = 0.0001; this.ghost = null; store.markDone(this.level.id);
    store.profile && (store.profile.last[this.world.id] = this.level.id);
    sfx.win(); this.fx.confetti(); say(CHEER[Math.floor(Math.random() * CHEER.length)]);
  }
  private help() { const g = this.pz.hint(); this.idle = 0; if (g) this.ghost = { g, t: 0 }; say(this.world.intro(this.level)); }
  update(dt: number) {
    this.t += dt; this.pz.update(dt); this.fx.update(dt); this.idle += dt;
    for (const b of this.btns) b.update(dt); this.nextB.update(dt);
    if (this.won) { this.won += dt; if (this.won > 1.1) this.nextB.visible = true; }
    if (this.ghost) { this.ghost.t += dt; if (this.ghost.t > 4.4) this.ghost = null; }
    this.bulbB.pulse = this.idle > 14 && !this.won;
    // In den allerersten Leveln zeigt die Hand von selbst, was zu tun ist.
    if (this.autoHelp && !this.won && !this.ghost && this.idle > 3.5) { const g = this.pz.hint(); this.idle = 0; if (g) this.ghost = { g, t: 0 }; }
  }
  draw(g: G, v: View) {
    g.save(); this.pz.draw(g, v); g.restore();
    for (const b of this.btns) b.draw(g);
    if (this.ghost) this.drawGhost(g, this.ghost.g, this.ghost.t);
    if (this.won > 0.7) {
      const k = pop((this.won - 0.7) / 0.5);
      g.fillStyle = `rgba(255,244,220,${Math.min(0.72, (this.won - 0.7) * 2)})`; g.fillRect(v.x, v.y, v.w, v.h);
      glow(g, 600, 430, 420, '255,226,120', 0.7); at(g, 460, 580, () => robot(g, 0, 0, 330, this.t, 1), 0, k); this.nextB.draw(g);
    }
    this.fx.draw(g);
  }
  private drawGhost(g: G, q: Gesture, t: number) {
    const c = t % 2.2, a = Math.min(1, c * 4, (2.2 - c) * 4);
    if (q.kind === 'tap') { const d = c < 0.7 ? 1 - ease(c / 0.7) : 0; hand(g, q.at.x + d * 60, q.at.y + d * 80, c > 0.8 && c < 1.15, a); }
    else if (q.kind === 'hold') hand(g, q.at.x, q.at.y, c > 0.4 && c < 1.9, a);
    else {
      const k = ease(Math.max(0, Math.min(1, (c - 0.45) / 1.3))) * (q.path.length - 1), i = Math.min(q.path.length - 2, Math.floor(k)), f = k - i, A = q.path[i], B = q.path[i + 1];
      if (A && B) hand(g, A.x + (B.x - A.x) * f, A.y + (B.y - A.y) * f, c > 0.35 && c < 1.8, a);
    }
  }
  down(p: Pt) {
    this.idle = 0; if (this.won) { if (this.nextB.down(p)) { this.cur = this.nextB; return true; } return false; }
    for (const b of this.btns) if (b.down(p)) { this.cur = b; return true; }
    this.ghost = null; const r = this.pz.down(p); if (r === false) return false; this.cur = this.pz; return true;
  }
  move(p: Pt) { this.idle = 0; if (this.cur === this.pz) this.pz.move(p); }
  up(p: Pt) { const c = this.cur; this.cur = null; if (c) c.up(p); }
}
