import type { G, View } from '../core/types';
import { C, at, box, circle, line } from '../core/art';
import { FLOOR, S, links, type Inst, type Sim } from './sim';

/** Zeichnet Kabel, Teile und Wasser – gemeinsam für Rätsel und freie Werkstatt. */
export function drawInst(g: G, it: Inst, t: number, x = it.x, y = it.y, k = 1) {
  const b = it.def.free ? it.bodies[0] : undefined;
  if (b && !b.getWorld?.()) return;
  if (it.def.free && it.bodies.length && (b!.getUserData() as any)?.dead) return;
  if (b) { if (!b.isActive()) return; const p = b.getPosition(); at(g, p.x * S, p.y * S, () => it.def.draw(g, it, t), b.getAngle(), k); } else at(g, x, y, () => it.def.draw(g, it, t), 0, k);
}
export function drawWires(g: G, w: [Inst, Inst][], t: number, pos: (i: Inst) => { x: number; y: number } = (i) => i) {
  for (const [a, b] of w) {
    const A = pos(a), B = pos(b), mx = (A.x + B.x) / 2, my = Math.max(A.y, B.y) + 34 + Math.abs(A.x - B.x) * 0.08;
    g.beginPath(); g.moveTo(A.x, A.y); g.quadraticCurveTo(mx, my, B.x, B.y); g.lineCap = 'round'; g.lineWidth = 10; g.strokeStyle = C.ink; g.stroke(); g.lineWidth = 5; g.strokeStyle = a.on ? C.yellow : C.red; g.stroke();
    if (a.on) for (let i = 0; i < 4; i++) { const q = (t * 1.2 + i / 4) % 1, r = 1 - q; circle(g, r * r * A.x + 2 * r * q * mx + q * q * B.x, r * r * A.y + 2 * r * q * my + q * q * B.y, 6, '#fffbe0', 2); }
  }
}
export function drawRoom(g: G, v: View, wall: string, floor: string = C.woodD) {
  g.fillStyle = wall; g.fillRect(v.x, v.y, v.w, v.h);
  // Lochwand: ruhig, damit Bauteile klar hervortreten
  g.fillStyle = 'rgba(29,58,69,.10)'; for (let x = Math.floor(v.x / 60) * 60; x < v.x + v.w; x += 60) for (let y = Math.floor(v.y / 60) * 60 + 20; y < FLOOR - 10; y += 60) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
  g.fillStyle = floor; g.fillRect(v.x, FLOOR, v.w, v.y + v.h - FLOOR); line(g, [v.x, FLOOR + 2, v.x + v.w, FLOOR + 2], C.ink, 5);
}
/** Tropfen verschmelzen beim Zeichnen zu einem Strahl oder einer Pfütze: Nachbarn werden mit runden Strichen verbunden. */
export function drawWater(g: G, sim: Sim) {
  const d = sim.dyn.filter((q) => q.u.kind === 'drop').map(({ b, u }) => { const p = b.getPosition(), v = b.getLinearVelocity(); return { x: p.x * S, y: p.y * S, px: p.x * S, py: p.y * S, vx: v.x, vy: v.y, u, n: 0 }; }); if (!d.length) return;
  type D = (typeof d)[number]; const jet = (a: D, c: D) => Math.hypot(a.px - c.px, a.py - c.py) < 95 && Math.abs(a.vx - c.vx) < 2.5 && Math.abs(a.vy - c.vy) < 5;
  // Aufeinanderfolgende Tropfen eines Hahns: Zittern herausmitteln
  const by = new Map<Inst, D[]>(); for (const a of d) if (a.u.src) { const l = by.get(a.u.src) ?? []; l[a.u.q!] = a; by.set(a.u.src, l); }
  const next = (a: D, k: number) => { const c = a.u.src && by.get(a.u.src)![a.u.q! + k]; return c && jet(a, c) ? c : null; };
  for (const a of d) { const p = next(a, -1), q = next(a, 1); if (p && q) { a.x = (p.px + a.px + q.px) / 3; a.y = (p.py + a.py + q.py) / 3; } }
  const W = [12, 15, 20], ln: number[][] = [[], [], []], dots: number[] = [];
  for (let i = 0; i < d.length; i++) {
    const a = d[i], f = next(a, 1);
    for (let k = i + 1; k < d.length; k++) { const c = d[k], e = Math.hypot(a.px - c.px, a.py - c.py); if (e < 28) { ln[2].push(a.x, a.y, c.x, c.y); a.n++; c.n++; } }
    if (f) { const e = Math.hypot(a.px - f.px, a.py - f.py); if (e >= 28) { ln[e < 48 ? 1 : 0].push(a.x, a.y, f.x, f.y); a.n++; f.n++; } }
  }
  // Der vorige Tropfen ist schon im Wasser aufgegangen: Strahl bis zur Oberfläche verlängern
  for (const a of d) if (a.u.src && a.u.q! > 0 && !by.get(a.u.src)![a.u.q! - 1] && Math.abs(a.vx) < 1.5 && a.vy > 6) { ln[0].push(a.x, a.y, a.x + (a.vx * S) / 12, Math.min(FLOOR - 8, a.y + (a.vy * S) / 12)); a.n++; }
  for (const a of d) if (!a.n) dots.push(a.x, a.y);
  g.lineCap = 'round';
  for (const [o, c] of [[6, C.blueD], [0, C.water]] as const) {
    g.strokeStyle = g.fillStyle = c;
    ln.forEach((l, i) => { if (!l.length) return; g.lineWidth = W[i] + o; g.beginPath(); for (let q = 0; q < l.length; q += 4) { g.moveTo(l[q], l[q + 1]); g.lineTo(l[q + 2], l[q + 3]); } g.stroke(); });
    g.beginPath(); for (let q = 0; q < dots.length; q += 2) { g.moveTo(dots[q] + 8 + o / 2, dots[q + 1]); g.arc(dots[q], dots[q + 1], 8 + o / 2, 0, 7); } g.fill();
  }
}
export function drawScene(g: G, parts: Inst[], sim: Sim | null, t: number, skip?: Inst | null, drag?: { x: number; y: number }) {
  const pos = (i: Inst) => (i === skip && drag ? drag : i);
  const lk = sim ? sim.wires : links(parts.map((p) => (p === skip && drag ? Object.assign(Object.create(p), { x: drag.x, y: drag.y, __o: p }) : p)) as Inst[]);
  drawWires(g, lk as [Inst, Inst][], t, pos);
  for (const p of parts) if (p !== skip && !p.def.free) drawInst(g, p, t);
  if (sim) {
    drawWater(g, sim);
  }
  for (const p of parts) if (p !== skip && p.def.free) drawInst(g, p, t);
}
export function trayBox(g: G, x: number, y: number, w: number, h: number) { box(g, x, y + 5, w, h, 26, C.ink, 0); box(g, x, y, w, h, 26, C.cream); }
