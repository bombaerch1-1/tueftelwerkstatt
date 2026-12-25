import type { G, Pt } from './types';
import { C, at, bulb, circle, gear, ink, line, poly, rr, star } from './art';
import { sfx } from './sfx';

export type Icon = 'play' | 'stop' | 'back' | 'home' | 'next' | 'prev' | 'bulb' | 'again' | 'trash' | 'check' | 'gear' | 'star' | 'plus' | 'album' | 'save';
export function icon(g: G, k: Icon, x: number, y: number, s: number, col: string = C.white) {
  at(g, x, y, () => {
    const o = 4.5;
    switch (k) {
      case 'play': poly(g, [-14, -22, 24, 0, -14, 22], col, o); break;
      case 'stop': rr(g, -17, -17, 34, 34, 6); ink(g, col, o); break;
      case 'back': case 'prev': poly(g, [-24, 0, 2, -24, 2, -9, 24, -9, 24, 9, 2, 9, 2, 24], col, o); break;
      case 'next': poly(g, [24, 0, -2, -24, -2, -9, -24, -9, -24, 9, -2, 9, -2, 24], col, o); break;
      case 'home': poly(g, [0, -26, 28, -2, 19, -2, 19, 22, -19, 22, -19, -2, -28, -2], col, o); rr(g, -6, 4, 12, 18, 2); ink(g, C.ink, 0); break;
      case 'bulb': bulb(g, 0, -6, 24, true); break;
      case 'again': g.beginPath(); g.arc(0, 0, 17, -0.7, 4.1); g.lineWidth = 15; g.strokeStyle = C.ink; g.lineCap = 'butt'; g.stroke(); g.lineWidth = 7; g.strokeStyle = col; g.stroke(); poly(g, [2, -28, 26, -22, 12, -2], col, o); break;
      case 'trash': rr(g, -16, -14, 32, 38, 5); ink(g, col, o); rr(g, -22, -22, 44, 9, 4); ink(g, col, o); line(g, [-6, -4, -6, 14], C.ink, 4); line(g, [6, -4, 6, 14], C.ink, 4); break;
      case 'check': line(g, [-18, 2, -5, 15, 19, -14], C.ink, 17); line(g, [-18, 2, -5, 15, 19, -14], col, 8); break;
      case 'gear': gear(g, 0, 0, 26, 8, 0, col, o); break;
      case 'star': star(g, 0, 0, 26, col === C.white ? C.yellow : col, o); break;
      case 'plus': line(g, [-18, 0, 18, 0], C.ink, 17); line(g, [0, -18, 0, 18], C.ink, 17); line(g, [-18, 0, 18, 0], col, 8); line(g, [0, -18, 0, 18], col, 8); break;
      case 'album': rr(g, -24, -20, 23, 40, 4); ink(g, col, o); rr(g, 1, -20, 23, 40, 4); ink(g, col, o); star(g, 12, -2, 8, C.yellow, 2.5); circle(g, -12, -2, 7, C.red, 2.5); break;
      case 'save': rr(g, -22, -22, 44, 44, 6); ink(g, col, o); rr(g, -12, 2, 24, 20, 2); ink(g, C.sky, 3); rr(g, -12, -22, 24, 13, 2); ink(g, C.metal, 3); break;
    }
  }, 0, s / 60);
}

/** Großer runder Knopf mit großzügiger Trefferfläche. Löst beim Loslassen aus, auch wenn der Finger etwas verrutscht. */
export class Btn {
  pressed = false; visible = true; pulse = false; private t = 0;
  constructor(public x: number, public y: number, public r: number, public icon: Icon | ((g: G) => void), public color: string, public onTap: () => void) {}
  hit(p: Pt, slop = 14) { return this.visible && Math.hypot(p.x - this.x, p.y - this.y) <= this.r + slop; }
  down(p: Pt) { if (!this.hit(p)) return false; this.pressed = true; sfx.tap(); return true; }
  up(p: Pt) { if (!this.pressed) return false; this.pressed = false; if (this.hit(p, 60)) this.onTap(); return true; }
  update(dt: number) { this.t += dt; }
  draw(g: G) {
    if (!this.visible) return;
    const k = this.pressed ? 0.9 : this.pulse ? 1 + Math.sin(this.t * 6) * 0.07 : 1;
    at(g, this.x, this.y, () => {
      circle(g, 0, this.pressed ? 2 : 6, this.r, C.ink, 5);
      circle(g, 0, 0, this.r, this.color, 5);
      g.beginPath(); g.arc(0, 0, this.r * 0.8, 3.6, 5.2); g.lineWidth = 5; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.5)'; g.stroke();
      if (typeof this.icon === 'function') this.icon(g); else icon(g, this.icon, 0, 0, this.r * 1.05);
    }, 0, k);
  }
}

export interface DragOpts<T> {
  /** Welches Teil liegt unter dem Finger? Großzügig sein (mind. 45 Radius)! */
  pick(p: Pt): T | null;
  pos(t: T): Pt;
  /** Teil wurde bei p losgelassen. Am besten auf das nächste Ziel einrasten (Radius 80+). */
  drop(t: T, p: Pt): void;
  /** Teil angetippt, ohne es zu ziehen (z.B. drehen). true = verbraucht, sonst wird es "ausgewählt". */
  tap?(t: T): boolean | void;
}
/**
 * Ziehen für kleine Hände. Zwei gleichwertige Wege:
 *  1) Ziehen und loslassen, 2) Teil antippen (leuchtet) und dann Ziel antippen.
 */
export class Drag<T> {
  item: T | null = null; at: Pt = { x: 0, y: 0 }; selected: T | null = null;
  private start: Pt = { x: 0, y: 0 }; private off: Pt = { x: 0, y: 0 }; private moved = false;
  constructor(private o: DragOpts<T>) {}
  get active() { return this.item !== null && this.moved; }
  /** Zeichenposition eines Teils: folgt dem Finger, wenn es gezogen wird. */
  posOf(t: T): Pt { return this.item === t && this.moved ? this.at : this.o.pos(t); }
  down(p: Pt): boolean {
    const t = this.o.pick(p);
    if (t !== null) { const q = this.o.pos(t); this.item = t; this.start = p; this.off = { x: q.x - p.x, y: q.y - p.y }; this.at = q; this.moved = false; sfx.pick(); return true; }
    if (this.selected !== null) { const s = this.selected; this.selected = null; this.o.drop(s, p); return true; }
    return false;
  }
  move(p: Pt) {
    if (this.item === null) return;
    if (!this.moved && Math.hypot(p.x - this.start.x, p.y - this.start.y) > 14) { this.moved = true; this.selected = null; }
    this.at = { x: p.x + this.off.x, y: p.y + this.off.y };
  }
  up(_p: Pt): boolean {
    const t = this.item; if (t === null) return false; this.item = null;
    if (this.moved) { this.moved = false; this.o.drop(t, this.at); }
    else if (!this.o.tap?.(t)) this.selected = this.selected === t ? null : t;
    return true;
  }
}
