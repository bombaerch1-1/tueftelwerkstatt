import type { G, Pt, Scene, View } from '../core/types';
import { C, at, bench, box, circle, gear, ink, robot, rr } from '../core/art';
import { Btn, icon } from '../core/ui';
import { say } from '../core/speech';
import { sfx } from '../core/sfx';
import { store } from '../core/store';
import { pop } from '../core/util';
import { freeModes, worlds } from '../registry';
import { avatar } from './avatars';
import { nav } from './nav';
import { openParents } from './parents';

interface Tile { x: number; y: number; w: number; h: number; color: string; dark: string; title: string; draw(g: G, t: number): void; go(): void; prog?: number }
export class HomeScene implements Scene {
  private t = 0; private tiles: Tile[] = []; private press: Tile | null = null; private btn: Btn; private hold = -1; private joy = 0;
  constructor() {
    const cw = 268, ch = 206, gap = 20, x0 = 34;
    worlds.forEach((w, i) => {
      const x = x0 + (i % 4) * (cw + gap), y = 128 + Math.floor(i / 4) * (ch + gap);
      this.tiles.push({ x, y, w: cw, h: ch, color: w.color, dark: w.dark, title: w.title, prog: w.levels.filter((l) => store.isDone(l.id)).length / w.levels.length, draw: (g, t) => w.icon(g, cw / 2, ch / 2 - 8, 130, t), go: () => nav.levels(w.id) });
    });
    freeModes.forEach((f, i) => {
      const n = freeModes.length, w = (1132 - gap * (n - 1)) / n;
      this.tiles.push({ x: x0 + i * (w + gap), y: 580, w, h: 196, color: f.color, dark: f.dark, title: f.title, draw: (g, t) => f.icon(g, w / 2, 98, 150, t), go: () => nav.free(f.id) });
    });
    this.btn = new Btn(1132, 62, 46, (g) => avatar(g, store.profile?.avatar ?? 0, 0, 0, 34), C.cream, () => nav.profile());
  }
  enter() { say('Was möchtest du bauen?'); }
  update(dt: number) {
    this.t += dt; this.btn.update(dt); this.joy = Math.max(0, this.joy - dt);
    if (this.hold >= 0) { this.hold += dt; if (this.hold > 2) { this.hold = -1; openParents(() => nav.home()); } }
  }
  draw(g: G, v: View) {
    bench(g, v, '#f3dfb4');
    gear(g, 190, 74, 46, 10, this.t * 0.5, C.metal); gear(g, 262, 44, 30, 7, -this.t * 0.72 + 0.3, C.yellow);
    robot(g, 100, 122, 122, this.t, this.joy > 0 ? 1 : 0);
    // Eltern-Schloss: 2 Sekunden halten
    circle(g, 1030, 62, 30, '#e5cf9f', 4); icon(g, 'gear', 1030, 62, 34, C.metal);
    if (this.hold > 0) { g.beginPath(); g.arc(1030, 62, 38, -1.57, -1.57 + (this.hold / 2) * 6.28); g.lineWidth = 8; g.strokeStyle = C.green; g.stroke(); }
    this.btn.draw(g);
    this.tiles.forEach((q, i) => {
      const k = pop((this.t - i * 0.04) / 0.4) * (this.press === q ? 0.95 : 1);
      at(g, q.x + q.w / 2, q.y + q.h / 2, () => {
        g.translate(-q.w / 2, -q.h / 2); box(g, 0, 9, q.w, q.h, 30, q.dark); box(g, 0, 0, q.w, q.h, 30, q.color);
        g.save(); rr(g, 3, 3, q.w - 6, q.h - 6, 27); g.clip(); circle(g, q.w / 2, q.h / 2 - 8, 88, 'rgba(255,255,255,.28)', 0); q.draw(g, this.t); g.restore();
        if (q.prog !== undefined) { rr(g, 24, q.h - 25, q.w - 48, 13, 7); ink(g, 'rgba(29,58,69,.25)', 0); if (q.prog > 0) { rr(g, 24, q.h - 25, Math.max(13, (q.w - 48) * q.prog), 13, 7); ink(g, C.cream, 0); } }
      }, 0, Math.max(0.01, k));
    });
  }
  down(p: Pt) {
    if (this.btn.down(p)) return true;
    if (Math.hypot(p.x - 1030, p.y - 62) < 40) { this.hold = 0; return true; }
    if (p.x < 180 && p.y < 128) { this.joy = 1.6; sfx.good(); say('Hallo! Ich bin Tüftel!'); return true; }
    this.press = this.tiles.find((q) => p.x > q.x - 8 && p.x < q.x + q.w + 8 && p.y > q.y - 8 && p.y < q.y + q.h + 8) ?? null;
    if (this.press) sfx.tap(); return !!this.press;
  }
  move() { /* nichts */ }
  up(p: Pt) {
    this.hold = -1; if (this.btn.up(p)) return; const q = this.press; this.press = null;
    if (q && p.x > q.x - 50 && p.x < q.x + q.w + 50 && p.y > q.y - 50 && p.y < q.y + q.h + 50) { say(q.title); q.go(); }
  }
}
