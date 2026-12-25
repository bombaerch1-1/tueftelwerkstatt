import { AABB, Vec2, type Body, type Fixture } from 'planck';
import type { G } from '../core/types';
import { C } from '../core/art';
import type { Inst, Sim } from './sim';
import { FLOOR, S } from './units';

/** Wasserteilchen. Ort in Pixeln, Geschwindigkeit in Pixeln pro Schritt (1/60 s). */
export interface Drop { x: number; y: number; vx: number; vy: number; ox: number; oy: number; rho: number; age: number; dead: boolean; src?: Inst; q: number }
/** Reichweite der Druckkräfte, Ruheabstand ≈ 9,5 px, Teilchenradius an Wänden */
const H = 18.5, R = 4.2, G0 = (20 * S) / 3600, SUB = 2;
/** Ruhedichte und Steifigkeiten (Doppeldichte-Verfahren nach Clavet u. a. 2005) */
const RHO0 = 1.7, K = 0.42, KN = 0.9, CELL = 40;
/** Fläche eines Teilchens in px² und seine Masse in kg bei Wasserdichte 1,2 */
export const DROP_A = 76;
export const DROP_KG = (1.2 * DROP_A) / S / S;
export const MAX_DROPS = 900;

const BOX = new AABB(new Vec2(), new Vec2());
type Shape = { c: true; x: number; y: number; r: number } | { c: false; open: boolean; v: number[]; n: number[] };
const cache = new WeakMap<Fixture, Shape>();
/** Umriss eines Körpers einmalig in Pixel umrechnen. */
function shape(f: Fixture): Shape {
  let s = cache.get(f); if (s) return s; const q = f.getShape() as any;
  if (q.getType() === 'circle') { const c = q.getCenter(); s = { c: true, x: c.x * S, y: c.y * S, r: q.getRadius() * S }; }
  else { const open = q.getType() === 'chain', v: number[] = [], n: number[] = []; for (const p of q.m_vertices) v.push(p.x * S, p.y * S); if (!open) for (const p of q.m_normals) n.push(p.x, p.y); s = { c: false, open, v, n }; }
  cache.set(f, s); return s;
}

/** Alles Feste, nach Kacheln sortiert, damit jedes Teilchen nur seine Nachbarschaft prüft. */
interface Wall { b: Body; f: Fixture; s: Shape; x0: number; y0: number; x1: number; y1: number }
const key = (x: number, y: number) => Math.floor(x / CELL) * 4096 + Math.floor(y / CELL);

export class Fluid {
  p: Drop[] = []; private still = new Map<number, Wall[]>(); private live = new Map<number, Wall[]>(); private bodies = -1; private I = new Int32Array(24000); private J = new Int32Array(24000); private Q = new Float32Array(24000); private n = 0; private ax = new Float32Array(MAX_DROPS); private ay = new Float32Array(MAX_DROPS); private rn = new Float32Array(MAX_DROPS);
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
    if (!this.p.length) return; const dt = 1 / SUB; this.walls();
    for (let s = 0; s < SUB; s++) {
      for (const d of this.p) { d.vy += G0 * dt; const v = Math.hypot(d.vx, d.vy); if (v > 15) { d.vx *= 15 / v; d.vy *= 15 / v; } d.ox = d.x; d.oy = d.y; d.x += d.vx * dt; d.y += d.vy * dt; }
      this.pairs(); this.relax(dt);
      for (const d of this.p) this.collide(d, dt);
      for (const d of this.p) { d.vx = (d.x - d.ox) / dt; d.vy = (d.y - d.oy) / dt; }
      this.smooth();
    }
    // Dünner Film am Boden versickert, gestautes Wasser bleibt stehen
    for (const d of this.p) { if (d.y > FLOOR - 12 && d.rho < 1.1) d.age += 1 / 60; else d.age = 0; if (d.age > 1.5 || d.x < 2 || d.x > this.sim.width - 2 || d.y > FLOOR + 40) d.dead = true; }
    this.p = this.p.filter((d) => !d.dead);
  }
  /** Wasserspiegel dicht neben einem Körper (Spalte links und rechts), null = dort steht kein Wasser. */
  level(cx: number, cy: number, hw: number, hh: number): number | null {
    const top = [1e9, 1e9], n = [0, 0];
    for (const d of this.p) { const dx = Math.abs(d.x - cx); if (dx > hw + 30 || dx < hw - 3 || d.y < cy - hh - 90 || d.y > cy + hh + 30 || d.rho < 0.35 || Math.abs(d.vy) > 3) continue; const i = d.x < cx ? 0 : 1; n[i]++; if (d.y < top[i]) top[i] = d.y; }
    const a = n[0] > 2, b = n[1] > 2; if (!a && !b) return null; return (a && b ? (top[0] + top[1]) / 2 : a ? top[0] : top[1]) - 4;
  }
  /** Alle Paare innerhalb der Reichweite, jedes nur einmal. */
  private pairs() {
    const p = this.p, grid = new Map<number, number[]>(); this.n = 0;
    for (let i = 0; i < p.length; i++) { const k = Math.floor(p[i].x / H) * 4096 + Math.floor(p[i].y / H), l = grid.get(k); if (l) l.push(i); else grid.set(k, [i]); }
    for (const [k, l] of grid) for (const o of [0, 1, 4095, 4096, 4097]) {
      const m = o ? grid.get(k + o) : l; if (!m) continue;
      for (let a = 0; a < l.length; a++) { const d = p[l[a]]; for (let b = o ? 0 : a + 1; b < m.length; b++) { const e = p[m[b]], dx = e.x - d.x, dy = e.y - d.y, r2 = dx * dx + dy * dy; if (r2 < H * H && this.n < 24000) { this.I[this.n] = l[a]; this.J[this.n] = m[b]; this.Q[this.n++] = 1 - Math.sqrt(r2) / H; } } }
    }
  }
  private relax(dt: number) {
    const { p, I, J, Q, n, ax, ay, rn } = this; for (let i = 0; i < p.length; i++) { p[i].rho = 0; rn[i] = ax[i] = ay[i] = 0; }
    for (let k = 0; k < n; k++) { const q = Q[k], a = q * q, b = a * q; p[I[k]].rho += a; p[J[k]].rho += a; rn[I[k]] += b; rn[J[k]] += b; }
    const f = dt * dt * H * 0.25;
    for (let k = 0; k < n; k++) {
      const i = I[k], j = J[k], d = p[i], e = p[j], q = Q[k], r = (1 - q) * H; let ux = 0, uy = 1; if (r > 0.01) { ux = (e.x - d.x) / r; uy = (e.y - d.y) / r; }
      const P = Math.max(-0.12, K * (d.rho - RHO0)) + Math.max(-0.12, K * (e.rho - RHO0)), m = Math.max(-1, Math.min(3, (P * q + KN * (rn[i] + rn[j]) * q * q) * f)); ax[i] -= ux * m; ay[i] -= uy * m; ax[j] += ux * m; ay[j] += uy * m;
    }
    for (let i = 0; i < p.length; i++) { p[i].x += ax[i]; p[i].y += ay[i]; }
  }
  /** Zähigkeit: Nachbarn gleichen ihre Geschwindigkeit etwas an – das Wasser beruhigt sich. */
  private smooth() {
    const { p, I, J, Q, n, ax, ay, rn } = this; for (let i = 0; i < p.length; i++) rn[i] = ax[i] = ay[i] = 0;
    for (let k = 0; k < n; k++) { const i = I[k], j = J[k], q = Q[k], x = (p[j].vx - p[i].vx) * q, y = (p[j].vy - p[i].vy) * q; ax[i] += x; ay[i] += y; ax[j] -= x; ay[j] -= y; rn[i] += q; rn[j] += q; }
    for (let i = 0; i < p.length; i++) { const w = 0.13 / Math.max(1, rn[i]); p[i].vx += ax[i] * w; p[i].vy += ay[i] * w; }
  }
  private walls() {
    const w = this.sim.world, all = w.getBodyCount(); const put = (m: Map<number, Wall[]>, b: Body) => { for (let f = b.getFixtureList(); f; f = f.getNext()) { if (f.isSensor()) continue; const s = shape(f), kids = s.c || !s.open ? 1 : s.v.length / 2 - 1; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < kids; i++) { f.getShape().computeAABB(BOX, b.getTransform(), i); x0 = Math.min(x0, BOX.lowerBound.x); y0 = Math.min(y0, BOX.lowerBound.y); x1 = Math.max(x1, BOX.upperBound.x); y1 = Math.max(y1, BOX.upperBound.y); }
      const q: Wall = { b, f, s, x0: x0 * S - 8, y0: y0 * S - 8, x1: x1 * S + 8, y1: y1 * S + 8 }; for (let X = Math.max(-2, Math.floor(q.x0 / CELL)); X <= Math.min(40, q.x1 / CELL); X++) for (let Y = Math.max(-6, Math.floor(q.y0 / CELL)); Y <= Math.min(18, q.y1 / CELL); Y++) { const k = X * 4096 + Y, l = m.get(k); if (l) l.push(q); else m.set(k, [q]); } } };
    if (all !== this.bodies) { this.bodies = all; this.still.clear(); for (let b = w.getBodyList(); b; b = b.getNext()) if (b.isStatic() && b.isActive()) put(this.still, b); }
    this.live.clear(); for (let b = w.getBodyList(); b; b = b.getNext()) if (!b.isStatic() && b.isActive()) put(this.live, b);
  }
  /** Aus festen und beweglichen Körpern herausschieben; bewegliche spüren die Gegenkraft (Strahldruck, Auftrieb). */
  private collide(d: Drop, dt: number) {
    const k = key(d.x, d.y); for (const L of [this.still.get(k), this.live.get(k)]) if (L) for (const w of L) if (d.x > w.x0 && d.x < w.x1 && d.y > w.y0 && d.y < w.y1) this.hit(d, dt, w.b, w.s);
  }
  private hit(d: Drop, dt: number, B: Body, s: Shape) {
      const xf = B.getTransform(), c = xf.q.c, n = xf.q.s, tx = xf.p.x * S, ty = xf.p.y * S;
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
        if (best >= R) return;
        /* war das Teilchen vorher vor einer anderen Fläche, wird es dorthin zurückgeschoben (dünne Wände halten dicht) */ const px = c * (d.ox - tx) + n * (d.oy - ty), py = -n * (d.ox - tx) + c * (d.oy - ty); let was = R * 0.5, kw = -1; for (let i = 0; i < N; i += 2) { const q = (px - s.v[i]) * s.n[i] + (py - s.v[i + 1]) * s.n[i + 1]; if (q > was) { was = q; kw = i; } } if (kw >= 0 && best < 0) { k = kw; best = (lx - s.v[k]) * s.n[k] + (ly - s.v[k + 1]) * s.n[k + 1]; }
        const ax = s.v[k], ay = s.v[k + 1], ex = s.v[(k + 2) % N] - ax, ey = s.v[(k + 3) % N] - ay, u = ((lx - ax) * ex + (ly - ay) * ey) / (ex * ex + ey * ey);
        if (best > 0 && (u < 0 || u > 1)) { const qx = lx - ax - ex * Math.max(0, Math.min(1, u)), qy = ly - ay - ey * Math.max(0, Math.min(1, u)), r = Math.hypot(qx, qy) || 0.01; pen = R - r; nx = qx / r; ny = qy / r; } else { pen = R - best; nx = s.n[k]; ny = s.n[k + 1]; }
      }
      if (pen <= 0) return;
      const wx = c * nx - n * ny, wy = n * nx + c * ny; d.x += wx * pen; d.y += wy * pen;
      if (B.isDynamic()) { /* Strahldruck: Impuls des auftreffenden Teilchens */ const at = new Vec2(d.x / S, d.y / S), u = B.getLinearVelocityFromWorldPoint(at), k = 60 / S, vn = (d.vx * k - u.x) * wx + (d.vy * k - u.y) * wy; if (vn < -0.8) B.applyLinearImpulse(new Vec2(wx * vn * DROP_KG, wy * vn * DROP_KG), at, true); }
  }
}

// ---------- Zeichnen: eine glatte Oberfläche statt einzelner Kugeln ----------
const Q = 5, NX = 312, NY = 164, F = new Float32Array(NX * NY), RAD = 14; let used: number[] = [];
const splat = (x: number, y: number, r: number) => {
  const X = x / Q + 12, Y = y / Q + 24, k = r / Q; for (let j = Math.max(1, Math.ceil(Y - k)); j <= Math.min(NY - 2, Y + k); j++) for (let i = Math.max(1, Math.ceil(X - k)); i <= Math.min(NX - 2, X + k); i++) { const e = ((i - X) ** 2 + (j - Y) ** 2) / (k * k); if (e < 1) { const c = j * NX + i; if (!F[c]) used.push(c); F[c] += (1 - e) * (1 - e); } }
};
/** Marching Squares über ein Dichtefeld: glatte Fläche mit feinem Rand und Glanzlinie an der Oberfläche. */
export function drawWater(g: G, sim: Sim) {
  const p = sim.fluid.p; if (!p.length) return; for (const c of used) F[c] = 0; used = [];
  const last = new Map<Inst, Drop>(), solo: Drop[] = [];
  for (const d of p) {
    if (d.rho < 0.35 && !d.src && d.vy > 1.5) { solo.push(d); continue; } splat(d.x, d.y, RAD); if (!d.src) continue; const e = last.get(d.src); last.set(d.src, d);
    // Fallender Strahl: Lücken zwischen aufeinanderfolgenden Teilchen schließen
    if (e && d.q - e.q === 1) { const l = Math.hypot(e.x - d.x, e.y - d.y); if (l > 8 && l < 46 && Math.abs(e.vx - d.vx) < 1.6) for (let q = 6; q < l; q += 6) splat(d.x + ((e.x - d.x) * q) / l, d.y + ((e.y - d.y) * q) / l, 11); }
  }
  const T = 0.46, edge: number[] = [], top: number[] = []; g.fillStyle = C.water; g.beginPath();
  const cells = new Set<number>(); for (const c of used) { cells.add(c); cells.add(c - 1); cells.add(c - NX); cells.add(c - NX - 1); }
  const full = (o: number) => F[o] >= T && F[o + 1] >= T && F[o + NX] >= T && F[o + NX + 1] >= T;
  for (const o of cells) {
    const X = ((o % NX) - 12) * Q, Y = (Math.floor(o / NX) - 24) * Q;
    if (full(o)) { if (cells.has(o - 1) && full(o - 1)) continue; let n = 1; while (full(o + n)) n++; g.rect(X, Y - 0.3, n * Q, Q + 0.6); continue; } // volle Kacheln zeilenweise
    const V = [F[o], F[o + 1], F[o + NX + 1], F[o + NX]], P = [X, Y, X + Q, Y, X + Q, Y + Q, X, Y + Q], out: number[] = [], cut: number[] = [];
    for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; if (V[i] >= T) out.push(P[i * 2], P[i * 2 + 1]); if (V[i] >= T !== V[k] >= T) { const u = (T - V[i]) / (V[k] - V[i]), x = P[i * 2] + (P[k * 2] - P[i * 2]) * u, y = P[i * 2 + 1] + (P[k * 2 + 1] - P[i * 2 + 1]) * u; out.push(x, y); cut.push(x, y); } }
    if (out.length > 4) { g.moveTo(out[0], out[1]); for (let i = 2; i < out.length; i += 2) g.lineTo(out[i], out[i + 1]); g.closePath(); }
    for (let i = 0; i + 3 < cut.length; i += 4) { edge.push(cut[i], cut[i + 1], cut[i + 2], cut[i + 3]); if (V[2] + V[3] > V[0] + V[1] + 0.25 && Math.abs(cut[i] - cut[i + 2]) > 3) top.push(cut[i], cut[i + 1], cut[i + 2], cut[i + 3]); }
  }
  g.fill(); g.lineCap = 'round';
  const lines = (l: number[], c: string, w: number, dy = 0) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < l.length; i += 4) { g.moveTo(l[i], l[i + 1] + dy); g.lineTo(l[i + 2], l[i + 3] + dy); } g.stroke(); };
  lines(edge, C.blueD, 2.4); lines(top, 'rgba(255,255,255,.5)', 2.4, 4.5);
  // Einzelne Tropfen: klein, rund mit Spitze gegen die Flugrichtung
  for (const d of solo) { const v = Math.hypot(d.vx, d.vy) || 1, ux = d.vx / v, uy = d.vy / v, l = Math.min(11, 5 + v), a = Math.atan2(uy, ux); g.beginPath(); g.arc(d.x, d.y, 4, a - 1.9, a + 1.9); g.lineTo(d.x - ux * l, d.y - uy * l); g.closePath(); g.lineWidth = 2.4; g.strokeStyle = C.blueD; g.stroke(); g.fillStyle = C.water; g.fill(); }
}
export type { Body };
