import { H, W, type Pt, type Scene, type View } from './types';
import { C, at, box, circle, poly } from './art';
import { sfx } from './sfx';
import { Btn } from './ui';
import { hush } from './speech';

/** Vollbild-Canvas, Skalierung, Eingabe und Szenenwechsel mit Zahnrad-freundlicher Blende. */
export class App {
  private g: CanvasRenderingContext2D; private scale = 1; private ox = 0; private oy = 0;
  view: View = { x: 0, y: 0, w: W, h: H };
  scene: Scene | null = null; private next: (() => Scene) | null = null; private fade = 1; private pid: number | null = null; private bid: number | null = null; private css = 1; private inset = [0, 0];
  /** Der eine Zurück-Knopf für alle Seiten: liegt über allem und klebt an der sichtbaren Bildschirmecke. */
  readonly backB = new Btn(58, 58, 48, 'back', C.red, () => this.back());
  constructor(private cv: HTMLCanvasElement) {
    this.g = cv.getContext('2d', { alpha: false })!;
    const fit = () => {
      const d = Math.min(2, window.devicePixelRatio || 1), w = innerWidth, h = innerHeight;
      cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = w + 'px'; cv.style.height = h + 'px';
      const s = Math.min(w / W, h / H); this.scale = s * d; this.css = s; const root = getComputedStyle(document.documentElement); this.inset = ['--sl', '--st'].map((k) => parseFloat(root.getPropertyValue(k)) || 0); this.ox = ((w - W * s) / 2) * d; this.oy = ((h - H * s) / 2) * d;
      this.view = { x: -this.ox / this.scale, y: -this.oy / this.scale, w: cv.width / this.scale, h: cv.height / this.scale }; this.placeBack();
    };
    fit(); addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 200));
    const pt = (e: PointerEvent): Pt => { const r = cv.getBoundingClientRect(), k = cv.width / r.width; return { x: ((e.clientX - r.left) * k - this.ox) / this.scale, y: ((e.clientY - r.top) * k - this.oy) / this.scale }; };
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault(); sfx.unlock(); if (this.next || !this.scene) return; const p = pt(e);
      // Zurück geht immer: auch mit aufgelegtem Handballen, während einer Animation oder über dem Jubelbild
      if (this.bid === null && this.backB.down(p)) { this.bid = e.pointerId; return; }
      if (this.pid !== null) return; const hit = this.scene.down(p); if (hit !== false) { this.pid = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch { /* egal */ } }
    });
    cv.addEventListener('pointermove', (e) => { if (e.pointerId === this.pid) { e.preventDefault(); this.scene?.move(pt(e)); } });
    const up = (e: PointerEvent) => { if (e.pointerId === this.bid) { this.bid = null; sfx.unlock(); this.backB.up(pt(e)); return; } if (e.pointerId === this.pid) { this.pid = null; sfx.unlock(); this.scene?.up(pt(e)); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    for (const ev of ['gesturestart', 'dblclick', 'contextmenu', 'touchstart']) document.addEventListener(ev, (e) => { if (e.target === cv) e.preventDefault(); }, { passive: false });
    let last = performance.now();
    const loop = (n: number) => { const dt = Math.min(0.05, (n - last) / 1000); last = n; this.tick(dt); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  /** Knopf mindestens 48 Einheiten; bei freiem Rand (Hochformat, breite Schirme) wächst er bis auf fingergerechte 38 px Radius. */
  private placeBack() {
    const v = this.view, free = Math.max((98 - v.x) / 2, (-v.y - 10) / 2), r = Math.max(48, Math.min(110, free, 38 / this.css)); this.backB.r = r;
    this.backB.x = v.x + r + 10 + Math.min(this.inset[0] / this.css, -v.x); this.backB.y = v.y + r + 10 + Math.min(this.inset[1] / this.css, 24);
  }
  /** Ein Schritt zurück (Knopf, Zurück-Geste des Browsers, Escape). false = es gibt kein Zurück. */
  back(): boolean { if (this.next) return true; const f = this.scene?.back?.(); if (!f) return false; hush(); f(); return true; }
  go(make: () => Scene) { if (!this.scene) { this.scene = make(); this.scene.enter?.(); } else this.next = make; }
  private tick(dt: number) {
    if (this.next) {
      this.fade += dt * 6;
      if (this.fade >= 1) { const m = this.next; this.next = null; this.scene?.exit?.(); this.pid = null; this.scene = m(); this.scene.enter?.(); }
    } else this.fade = Math.max(0, this.fade - dt * 5);
    this.scene?.update(dt); this.backB.visible = !!this.scene?.back?.(); this.backB.update(dt);
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = C.paper; g.fillRect(0, 0, this.cv.width, this.cv.height);
    g.setTransform(this.scale, 0, 0, this.scale, this.ox, this.oy);
    if (this.scene) { g.save(); this.scene.draw(g, this.view); g.restore(); this.backB.draw(g); }
    if (this.view.h > 1500) turnHint(g, this.view);
    if (this.fade > 0) { g.globalAlpha = Math.min(1, this.fade); g.fillStyle = C.cream; g.fillRect(this.view.x, this.view.y, this.view.w, this.view.h); g.globalAlpha = 1; }
  }
}
/** Hochformat: Das Spiel läuft weiter, ein sich drehendes Tablet zeigt, dass quer mehr Platz ist. */
function turnHint(g: CanvasRenderingContext2D, v: View) {
  const t = (performance.now() / 1000) % 4, a = t < 1 ? 0 : t < 2 ? (t - 1) * (t - 1) * (3 - 2 * (t - 1)) : 1, y = v.y / 2, k = Math.min(1.5, -v.y / 260);
  at(g, W / 2, y, () => { at(g, 0, 0, () => { box(g, -52, -74, 104, 148, 16, C.dark, 6); box(g, -40, -60, 80, 116, 6, C.sky, 4); circle(g, 0, 65, 4, C.cream, 0); }, a * Math.PI / 2); g.beginPath(); g.arc(0, 0, 112, -2.3, -0.8); g.lineWidth = 16; g.strokeStyle = C.ink; g.lineCap = 'round'; g.stroke(); g.lineWidth = 8; g.strokeStyle = C.yellow; g.stroke(); poly(g, [98, -58, 58, -72, 92, -100], C.yellow, 5); }, 0, k);
}
