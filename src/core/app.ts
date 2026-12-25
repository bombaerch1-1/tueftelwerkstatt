import { H, W, type Pt, type Scene, type View } from './types';
import { C } from './art';
import { sfx } from './sfx';

/** Vollbild-Canvas, Skalierung, Eingabe und Szenenwechsel mit Zahnrad-freundlicher Blende. */
export class App {
  private g: CanvasRenderingContext2D; private scale = 1; private ox = 0; private oy = 0;
  view: View = { x: 0, y: 0, w: W, h: H };
  scene: Scene | null = null; private next: (() => Scene) | null = null; private fade = 1; private pid: number | null = null;
  constructor(private cv: HTMLCanvasElement) {
    this.g = cv.getContext('2d', { alpha: false })!;
    const fit = () => {
      const d = Math.min(2, window.devicePixelRatio || 1), w = innerWidth, h = innerHeight;
      cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = w + 'px'; cv.style.height = h + 'px';
      const s = Math.min(w / W, h / H); this.scale = s * d; this.ox = ((w - W * s) / 2) * d; this.oy = ((h - H * s) / 2) * d;
      this.view = { x: -this.ox / this.scale, y: -this.oy / this.scale, w: cv.width / this.scale, h: cv.height / this.scale };
    };
    fit(); addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 200));
    const pt = (e: PointerEvent): Pt => { const r = cv.getBoundingClientRect(), k = cv.width / r.width; return { x: ((e.clientX - r.left) * k - this.ox) / this.scale, y: ((e.clientY - r.top) * k - this.oy) / this.scale }; };
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault(); sfx.unlock(); if (this.pid !== null || this.next || !this.scene) return;
      const hit = this.scene.down(pt(e)); if (hit !== false) { this.pid = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch { /* egal */ } }
    });
    cv.addEventListener('pointermove', (e) => { if (e.pointerId === this.pid) { e.preventDefault(); this.scene?.move(pt(e)); } });
    const up = (e: PointerEvent) => { if (e.pointerId === this.pid) { this.pid = null; sfx.unlock(); this.scene?.up(pt(e)); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    for (const ev of ['gesturestart', 'dblclick', 'contextmenu', 'touchstart']) document.addEventListener(ev, (e) => { if (e.target === cv) e.preventDefault(); }, { passive: false });
    let last = performance.now();
    const loop = (n: number) => { const dt = Math.min(0.05, (n - last) / 1000); last = n; this.tick(dt); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  go(make: () => Scene) { if (!this.scene) { this.scene = make(); this.scene.enter?.(); } else this.next = make; }
  private tick(dt: number) {
    if (this.next) {
      this.fade += dt * 6;
      if (this.fade >= 1) { const m = this.next; this.next = null; this.scene?.exit?.(); this.pid = null; this.scene = m(); this.scene.enter?.(); }
    } else this.fade = Math.max(0, this.fade - dt * 5);
    this.scene?.update(dt);
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = C.paper; g.fillRect(0, 0, this.cv.width, this.cv.height);
    g.setTransform(this.scale, 0, 0, this.scale, this.ox, this.oy);
    if (this.scene) { g.save(); this.scene.draw(g, this.view); g.restore(); }
    if (this.fade > 0) { g.globalAlpha = Math.min(1, this.fade); g.fillStyle = C.cream; g.fillRect(this.view.x, this.view.y, this.view.w, this.view.h); g.globalAlpha = 1; }
  }
}
