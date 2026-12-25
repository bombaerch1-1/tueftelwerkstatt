import { AABB, Vec2, type Body, type Fixture } from 'planck';
import type { G } from '../core/types';
import { C } from '../core/art';
import type { Inst, Sim } from './sim';
import { FLOOR, S } from './units';

/** Wasserteilchen. Ort in Pixeln, Geschwindigkeit in Pixeln pro Schritt (1/60 s). */
export interface Drop { x: number; y: number; vx: number; vy: number; ox: number; oy: number; rho: number; age: number; dead: boolean; src?: Inst; q: number }
/** Reichweite der Druckkräfte, Ruheabstand ≈ 14 px, Teilchenradius an Wänden */
const H = 27, R = 6, G0 = (20 * S) / 3600, SUB = 2;
/** Ruhedichte und Steifigkeiten (Doppeldichte-Verfahren nach Clavet u. a. 2005) */
const RHO0 = 1.7, K = 0.32, KN = 0.75;
/** Masse eines Teilchens in kg: Fläche 14×14 px bei Wasserdichte 1,2 */
export const DROP_KG = (1.2 * 196) / S / S;
export const MAX_DROPS = 420;

type Shape = { c: true; x: number; y: number; r: number } | { c: false; open: boolean; v: number[]; n: number[] };
const cache = new WeakMap<Fixture, Shape>();
/** Umriss eines Körpers einmalig in Pixel umrechnen. */
function shape(f: Fixture): Shape {
  let s = cache.get(f); if (s) return s; const q = f.getShape() as any;
  if (q.getType() === 'circle') { const c = q.getCenter(); s = { c: true, x: c.x * S, y: c.y * S, r: q.getRadius() * S }; }
  else { const open = q.getType() === 'chain', v: number[] = [], n: number[] = []; for (const p of q.m_vertices) v.push(p.x * S, p.y * S); if (!open) for (const p of q.m_normals) n.push(p.x, p.y); s = { c: false, open, v, n }; }
  cache.set(f, s); return s;
}

export class Fluid {
  p: Drop[] = []; private grid = new Map<number, Drop[]>(); private box = new AABB(new Vec2(), new Vec2());
  constructor(private sim: Sim) {}
  add(x: number, y: number, vx = 0, vy = 1.3, src?: Inst) {
    if (this.p.length >= MAX_DROPS) this.p.shift();
    this.p.push({ x, y, vx, vy, ox: x, oy: y, rho: 0, age: 0, dead: false, src, q: src ? src.n++ : 0 });
  }
  /** Entnimmt alle Teilchen im Rechteck (Mitte, Größe), auf die `ok` zutrifft. */
  take(cx: number, cy: number, w: number, h: number, ok?: (d: Drop) => boolean, max = 1e9) {
    let n = 0; for (const d of this.p) if (n < max && !d.dead && Math.abs(d.x - cx) < w / 2 && Math.abs(d.y - cy) < h / 2 && (!ok || ok(d))) { d.dead = true; n++; }
    if (n) this.p = this.p.filter((d) => !d.dead); return n;
  }
  step() {
    if (!this.p.length) return; const dt = 1 / SUB;
    for (let s = 0; s < SUB; s++) {
      for (const d of this.p) { d.vy += G0 * dt; const v = Math.hypot(d.vx, d.vy); if (v > 15) { d.vx *= 15 / v; d.vy *= 15 / v; } d.ox = d.x; d.oy = d.y; d.x += d.vx * dt; d.y += d.vy * dt; }
      this.relax(dt);
      for (const d of this.p) this.collide(d, dt);
      for (const d of this.p) { d.vx = (d.x - d.ox) / dt; d.vy = (d.y - d.oy) / dt; }
      this.smooth();
    }
    // Dünner Film am Boden versickert, gestautes Wasser bleibt stehen
    for (const d of this.p) { if (d.y > FLOOR - 16 && d.rho < 1.1) d.age += 1 / 60; else d.age = 0; if (d.age > 1.5 || d.x < 2 || d.x > this.sim.width - 2 || d.y > FLOOR + 40) d.dead = true; }
    this.p = this.p.filter((d) => !d.dead);
  }
  /** Wasserspiegel dicht neben einem Körper (Spalte links und rechts), null = dort steht kein Wasser. */
  level(cx: number, cy: number, hw: number, hh: number): number | null {
    const top = [1e9, 1e9], n = [0, 0];
    for (const d of this.p) { const dx = Math.abs(d.x - cx); if (dx > hw + 34 || dx < hw - 4 || d.y < cy - hh - 90 || d.y > cy + hh + 30 || d.rho < 0.8 || Math.abs(d.vy) > 3) continue; const i = d.x < cx ? 0 : 1; n[i]++; if (d.y < top[i]) top[i] = d.y; }
    const a = n[0] > 2, b = n[1] > 2; if (!a && !b) return null; return (a && b ? (top[0] + top[1]) / 2 : a ? top[0] : top[1]) - 6;
  }
  private near(d: Drop, fn: (e: Drop, dx: number, dy: number, r: number) => void) {
    const cx = Math.floor(d.x / H), cy = Math.floor(d.y / H);
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cy - 1; j <= cy + 1; j++) { const l = this.grid.get(i * 4096 + j); if (l) for (const e of l) if (e !== d) { const dx = e.x - d.x, dy = e.y - d.y, r2 = dx * dx + dy * dy; if (r2 < H * H) fn(e, dx, dy, Math.sqrt(r2)); } }
  }
  private relax(dt: number) {
    this.grid.clear(); for (const d of this.p) { const k = Math.floor(d.x / H) * 4096 + Math.floor(d.y / H), l = this.grid.get(k); if (l) l.push(d); else this.grid.set(k, [d]); }
    for (const d of this.p) {
      let rho = 0, rn = 0; const nb: { e: Drop; ux: number; uy: number; q: number }[] = [];
      this.near(d, (e, dx, dy, r) => { const q = 1 - r / H; rho += q * q; rn += q * q * q; nb.push(r > 0.01 ? { e, ux: dx / r, uy: dy / r, q } : { e, ux: 0, uy: 1, q }); });
      d.rho = rho; const P = Math.max(-0.12, K * (rho - RHO0)) * dt * dt * H * 0.5, Pn = KN * rn * dt * dt * H * 0.5; let mx = 0, my = 0;
      for (const b of nb) { const m = Math.min(4, P * b.q + Pn * b.q * b.q) * 0.5; b.e.x += b.ux * m; b.e.y += b.uy * m; mx -= b.ux * m; my -= b.uy * m; }
      d.x += mx; d.y += my;
    }
  }
  /** Zähigkeit: Nachbarn gleichen ihre Geschwindigkeit etwas an – das Wasser beruhigt sich. */
  private smooth() {
    for (const d of this.p) { let ax = 0, ay = 0, w = 0; this.near(d, (e, _x, _y, r) => { const q = 1 - r / H; ax += (e.vx - d.vx) * q; ay += (e.vy - d.vy) * q; w += q; }); if (w) { d.vx += (ax / Math.max(1, w)) * 0.12; d.vy += (ay / Math.max(1, w)) * 0.12; } }
  }
  /** Aus festen und beweglichen Körpern herausschieben; bewegliche spüren die Gegenkraft (Strahldruck, Auftrieb). */
  private collide(d: Drop, dt: number) {
    const b = this.box; b.lowerBound.set((Math.min(d.x, d.ox) - R) / S, (Math.min(d.y, d.oy) - R) / S); b.upperBound.set((Math.max(d.x, d.ox) + R) / S, (Math.max(d.y, d.oy) + R) / S);
    this.sim.world.queryAABB(b, (f) => {
      if (f.isSensor()) return true; const B = f.getBody(); if (!B.isActive()) return true;
      const s = shape(f), xf = B.getTransform(), c = xf.q.c, n = xf.q.s, tx = xf.p.x * S, ty = xf.p.y * S;
      const lx = c * (d.x - tx) + n * (d.y - ty), ly = -n * (d.x - tx) + c * (d.y - ty); let nx = 0, ny = 0, pen = 0;
      if (s.c) { const dx = lx - s.x, dy = ly - s.y, r = Math.hypot(dx, dy) || 0.01; pen = s.r + R - r; nx = dx / r; ny = dy / r; }
      else if (s.open) {
        const px = c * (d.ox - tx) + n * (d.oy - ty), py = -n * (d.ox - tx) + c * (d.oy - ty);
        for (let i = 0; i + 3 < s.v.length; i += 2) {
          const ax = s.v[i], ay = s.v[i + 1], ex = s.v[i + 2] - ax, ey = s.v[i + 3] - ay, L = ex * ex + ey * ey, u = Math.max(0, Math.min(1, ((lx - ax) * ex + (ly - ay) * ey) / L)), qx = lx - ax - ex * u, qy = ly - ay - ey * u, r = Math.hypot(qx, qy);
          const l = Math.sqrt(L), mx = -ey / l, my = ex / l, now = (lx - ax) * mx + (ly - ay) * my, was = (px - ax) * mx + (py - ay) * my;
          // Rinne nicht durchschlagen: auf der alten Seite bleiben
          if (now * was < 0 && u > 0 && u < 1 && r < 14) { const g = Math.sign(was); pen = R + Math.abs(now); nx = mx * g; ny = my * g; break; }
          if (R - r > pen && r > 0.01) { pen = R - r; nx = qx / r; ny = qy / r; }
        }
      } else {
        let best = -1e9, k = 0; const N = s.v.length; for (let i = 0; i < N; i += 2) { const q = (lx - s.v[i]) * s.n[i] + (ly - s.v[i + 1]) * s.n[i + 1]; if (q > best) { best = q; k = i; } }
        if (best >= R) return true;
        const ax = s.v[k], ay = s.v[k + 1], ex = s.v[(k + 2) % N] - ax, ey = s.v[(k + 3) % N] - ay, u = ((lx - ax) * ex + (ly - ay) * ey) / (ex * ex + ey * ey);
        if (best > 0 && (u < 0 || u > 1)) { const qx = lx - ax - ex * Math.max(0, Math.min(1, u)), qy = ly - ay - ey * Math.max(0, Math.min(1, u)), r = Math.hypot(qx, qy) || 0.01; pen = R - r; nx = qx / r; ny = qy / r; } else { pen = R - best; nx = s.n[k]; ny = s.n[k + 1]; }
      }
      if (pen <= 0) return true;
      const wx = c * nx - n * ny, wy = n * nx + c * ny; d.x += wx * pen; d.y += wy * pen;
      if (B.isDynamic()) { /* Strahldruck: Impuls des auftreffenden Teilchens */ const at = new Vec2(d.x / S, d.y / S), u = B.getLinearVelocityFromWorldPoint(at), k = 60 / S, vn = (d.vx * k - u.x) * wx + (d.vy * k - u.y) * wy; if (vn < -0.8) B.applyLinearImpulse(new Vec2(wx * vn * DROP_KG, wy * vn * DROP_KG), at, true); }
      return true;
    });
  }
}

// ---------- Zeichnen: eine glatte Oberfläche statt einzelner Kugeln ----------
const Q = 8, NX = 200, NY = 100; const F = new Float32Array(NX * NY); let used: number[] = [];
const splat = (x: number, y: number, r: number) => {
  const X = x / Q + 8, Y = y / Q + 8, k = r / Q; for (let j = Math.max(1, Math.ceil(Y - k)); j <= Math.min(NY - 2, Y + k); j++) for (let i = Math.max(1, Math.ceil(X - k)); i <= Math.min(NX - 2, X + k); i++) { const e = ((i - X) ** 2 + (j - Y) ** 2) / (k * k); if (e < 1) { const c = j * NX + i; if (!F[c]) used.push(c); F[c] += (1 - e) * (1 - e); } }
};
/** Marching Squares über ein Dichtefeld. */
export function drawWater(g: G, sim: Sim) {
  const p = sim.fluid.p; if (!p.length) return; for (const c of used) F[c] = 0; used = [];
  const last = new Map<Inst, Drop>(), solo: Drop[] = [];
  for (const d of p) {
    if (d.rho < 0.02 && d.vy > 1 && !d.src) { solo.push(d); continue; } splat(d.x, d.y, 19); if (!d.src) continue; const e = last.get(d.src); last.set(d.src, d);
    // Fallender Strahl: Lücken zwischen aufeinanderfolgenden Teilchen schließen
    if (e && d.q - e.q === 1) { const l = Math.hypot(e.x - d.x, e.y - d.y); if (l > 12 && l < 70 && Math.abs(e.vx - d.vx) < 2) for (let q = 9; q < l; q += 9) splat(d.x + ((e.x - d.x) * q) / l, d.y + ((e.y - d.y) * q) / l, 17); }
  }
  const T = 0.42, seen = new Set<number>(), fill: number[][] = [], edge: number[] = [];
  for (const c of used) for (const o of [c, c - 1, c - NX, c - NX - 1]) {
    if (seen.has(o)) continue; seen.add(o); const a = F[o], b = F[o + 1], e = F[o + NX + 1], f = F[o + NX], X = ((o % NX) - 8) * Q, Y = (Math.floor(o / NX) - 8) * Q;
    const V = [a, b, e, f], P = [X, Y, X + Q, Y, X + Q, Y + Q, X, Y + Q], out: number[] = [], cut: number[] = [];
    for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; if (V[i] >= T) out.push(P[i * 2], P[i * 2 + 1]); if (V[i] >= T !== V[k] >= T) { const u = (T - V[i]) / (V[k] - V[i]), x = P[i * 2] + (P[k * 2] - P[i * 2]) * u, y = P[i * 2 + 1] + (P[k * 2 + 1] - P[i * 2 + 1]) * u; out.push(x, y); cut.push(x, y); } }
    if (out.length > 4) fill.push(out); if (cut.length >= 4) edge.push(cut[0], cut[1], cut[2], cut[3]); if (cut.length === 8) edge.push(cut[4], cut[5], cut[6], cut[7]);
  }
  g.lineCap = 'round'; g.strokeStyle = C.blueD; g.lineWidth = 6; g.beginPath(); for (let i = 0; i < edge.length; i += 4) { g.moveTo(edge[i], edge[i + 1]); g.lineTo(edge[i + 2], edge[i + 3]); } g.stroke();
  g.fillStyle = C.water; g.beginPath(); for (const o of fill) { g.moveTo(o[0], o[1]); for (let i = 2; i < o.length; i += 2) g.lineTo(o[i], o[i + 1]); g.closePath(); } g.fill();
  g.strokeStyle = C.water; g.lineWidth = 1; g.stroke();
  // Einzelne Regentropfen: rund mit Spitze
  for (const d of solo) { g.beginPath(); g.arc(d.x, d.y, 7, -0.35, Math.PI + 0.35); g.lineTo(d.x, d.y - 15); g.closePath(); g.lineWidth = 5; g.strokeStyle = C.blueD; g.stroke(); g.fillStyle = C.water; g.fill(); }
}
export type { Body };
