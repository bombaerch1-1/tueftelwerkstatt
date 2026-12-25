import type { FreeMode } from '../../registry';
import type { G, Pt, Scene, View } from '../../core/types';
import { C, at, circle, line } from '../../core/art';
import { sfx } from '../../core/sfx';
import { hush } from '../../core/speech';
import { ease } from '../../core/util';
import { Drive } from './drive';
import { Album, Garage } from './garage';
import { EXAMPLES, copy, drawVehicle, load, openCopy, persist } from './model';

type Page = { leave: () => void; enter(): void; update(dt: number): void; draw(g: G, v: View): void; down(p: Pt): boolean; move?(p: Pt): void; up(p: Pt): void };

export class VehicleScene implements Scene {
  private s = load(); page!: Page; private next: (() => Page) | null = null; private door = 0; private view: View = { x: 0, y: 0, w: 1200, h: 800 };
  private main = false; private fresh = false; private second: number | null = null; private off: (() => void) | null = null;
  constructor(private exitTo: () => void) { this.page = this.garage(); }
  private garage(): Page { return new Garage(this.s, this.exitTo, () => this.go(() => this.album()), () => this.go(() => this.drive())); }
  private album(): Page { return new Album(this.s, () => this.go(() => this.garage()), (slot, ex) => { if (ex >= 0) openCopy(this.s, EXAMPLES[ex].v); else { persist(this.s); this.s.sel = slot; this.s.cur = copy(this.s.slots[slot] ?? []); persist(this.s); } this.go(() => this.garage()); }); }
  private drive(): Page { return new Drive(copy(this.s.cur), this.s.theme, () => this.go(() => this.garage()), () => this.go(() => this.garage()), (i) => { this.s.theme = i; persist(this.s); }); }
  /** Wechsel mit Rolltor */
  private go(f: () => Page) { if (this.next || this.door < 0) return; this.next = f; this.door = 0.001; sfx.whoosh(); }
  enter() {
    this.page.enter(); if (typeof window === 'undefined') return;
    // Der Rahmen kennt nur einen Finger; beim Fahren darf ein zweiter den Stern-Knopf drücken.
    const pt = (e: PointerEvent): Pt => { const r = document.querySelector('canvas')!.getBoundingClientRect(), v = this.view; return { x: v.x + ((e.clientX - r.left) / r.width) * v.w, y: v.y + ((e.clientY - r.top) / r.height) * v.h }; };
    const d = (e: PointerEvent) => { if (this.fresh) { this.fresh = false; return; } if (this.main && this.second === null && this.page instanceof Drive && !this.next) { this.second = e.pointerId; this.page.extraDown(pt(e)); } };
    const u = (e: PointerEvent) => { if (e.pointerId === this.second) { this.second = null; if (this.page instanceof Drive) this.page.extraUp(); } };
    addEventListener('pointerdown', d); addEventListener('pointerup', u); addEventListener('pointercancel', u); this.off = () => { removeEventListener('pointerdown', d); removeEventListener('pointerup', u); removeEventListener('pointercancel', u); };
  }
  back() { return this.next ? null : this.page.leave; }
  exit() { this.off?.(); hush(); persist(this.s); }
  update(dt: number) {
    if (this.next) { this.door += dt * 3.4; if (this.door >= 1.15) { this.page = this.next(); this.next = null; this.door = -1.1; this.page.enter(); } } else if (this.door < 0) this.door = Math.min(0, this.door + dt * 3);
    this.page.update(dt);
  }
  draw(g: G, v: View) {
    this.view = v; this.page.draw(g, v); const k = ease(Math.min(1, Math.abs(this.door))); if (k <= 0) return;
    const y = v.y - v.h * (1 - k); g.fillStyle = C.metal; g.fillRect(v.x, y, v.w, v.h); for (let q = 0; q < v.h; q += 50) { g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(v.x, y + q + 6, v.w, 8); g.fillStyle = C.metalD; g.fillRect(v.x, y + q + 42, v.w, 8); }
    line(g, [v.x, y + v.h, v.x + v.w, y + v.h], C.ink, 12); circle(g, 600, y + v.h - 40, 16, C.red, 5);
  }
  down(p: Pt) { if (this.next) return false; const r = this.page.down(p); if (r) this.main = this.fresh = true; return r; }
  move(p: Pt) { this.page.move?.(p); }
  up(p: Pt) { this.main = false; this.page.up(p); }
}
const mode: FreeMode = {
  id: 'vehicles', title: 'Fahrzeuge erfinden', color: '#e99a8b', dark: C.redD,
  icon(g, x, y, s, t) {
    at(g, x, y, () => {
      line(g, [-88, 66, 88, 66], C.ink, 6); for (let i = 0; i < 4; i++) { const q = 84 - ((t * 70 + i * 48) % 180); line(g, [q, 78, q - 20, 78], 'rgba(29,58,69,.35)', 6); }
      for (let i = 0; i < 3; i++) { const k = (t * 0.9 + i / 3) % 1; circle(g, -78 - k * 26, 26 - k * 32, 5 + k * 9, `rgba(255,255,255,${0.8 * (1 - k)})`, 0); }
      const b = Math.abs(Math.sin(t * 6)) * 2.5; at(g, -58, -45 - b, () => drawVehicle(g, ICON, { t, run: 1, spin: () => t * 5, mood: 1 }), 0, 0.64);
    }, 0, s / 190);
  },
  open: (exit) => new VehicleScene(exit),
};
const ICON = [{ x: 0, y: 1, p: 'gas', c: 3 }, { x: 1, y: 1, p: 'metal', c: 0 }, { x: 2, y: 1, p: 'nose', c: 0 }, { x: 1, y: 0, p: 'carcab', c: 0, d: 'cat' }, { x: 2, y: 0, p: 'horn' }, { x: 0, y: 2, p: 'wbig' }, { x: 2, y: 2, p: 'wmed', c: 1 }];
export default mode;
