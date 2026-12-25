import type { G } from './types';
import { C, circle, star } from './art';
interface P { x: number; y: number; vx: number; vy: number; a: number; va: number; life: number; max: number; r: number; c: string; k: 'conf' | 'spark' | 'puff' | 'star' | 'drop' }
const COL = [C.red, C.yellow, C.green, C.blue, C.purple, C.orange];
/** Partikel für Rückmeldung. Jede Berührung soll sichtbar etwas auslösen. */
export class Fx {
  ps: P[] = [];
  private add(p: Partial<P> & { x: number; y: number }) {
    if (this.ps.length > 260) return;
    this.ps.push({ vx: 0, vy: 0, a: Math.random() * 6, va: 0, life: 0, max: 1, r: 8, c: C.yellow, k: 'spark', ...p });
  }
  confetti(x = 600, y = 260, n = 110) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = 200 + Math.random() * 620; this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 260, va: (Math.random() - 0.5) * 14, max: 1.8 + Math.random() * 1.4, r: 9 + Math.random() * 8, c: COL[i % 6], k: i % 7 ? 'conf' : 'star' }); }
  }
  sparks(x: number, y: number, n = 10, c: string = C.yellow) {
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.3, v = 120 + Math.random() * 140; this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, max: 0.45, r: 7, c }); }
  }
  puff(x: number, y: number, n = 6, c = 'rgba(255,255,255,.85)') {
    for (let i = 0; i < n; i++) this.add({ x, y, vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.7) * 90, max: 0.6, r: 16, c, k: 'puff' });
  }
  drops(x: number, y: number, n = 6, c: string = C.water) {
    for (let i = 0; i < n; i++) this.add({ x, y, vx: (Math.random() - 0.5) * 240, vy: -Math.random() * 260, max: 0.6, r: 7, c, k: 'drop' });
  }
  update(dt: number) {
    for (const p of this.ps) {
      p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
      if (p.k === 'conf' || p.k === 'star' || p.k === 'drop') p.vy += 900 * dt; else p.vy *= 1 - 2 * dt;
      p.vx *= 1 - 1.4 * dt; if (p.k === 'conf' && p.vy > 260) p.vy = 260;
    }
    this.ps = this.ps.filter((p) => p.life < p.max);
  }
  draw(g: G) {
    for (const p of this.ps) {
      const q = 1 - p.life / p.max; g.globalAlpha = Math.min(1, q * 2.5);
      if (p.k === 'conf') { g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.r / 2, -p.r * 0.3 * Math.cos(p.a * 2), p.r, p.r * 0.7); g.restore(); }
      else if (p.k === 'star') star(g, p.x, p.y, p.r * 1.3, C.yellow, 3, p.a);
      else if (p.k === 'puff') circle(g, p.x, p.y, p.r * (1.4 - q * 0.6), p.c, 0);
      else circle(g, p.x, p.y, p.r * q, p.c, 0);
    }
    g.globalAlpha = 1;
  }
}
