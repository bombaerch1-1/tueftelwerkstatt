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
export function drawScene(g: G, parts: Inst[], sim: Sim | null, t: number, skip?: Inst | null, drag?: { x: number; y: number }) {
  const pos = (i: Inst) => (i === skip && drag ? drag : i);
  const lk = sim ? sim.wires : links(parts.map((p) => (p === skip && drag ? Object.assign(Object.create(p), { x: drag.x, y: drag.y, __o: p }) : p)) as Inst[]);
  drawWires(g, lk as [Inst, Inst][], t, pos);
  for (const p of parts) if (p !== skip && !p.def.free) drawInst(g, p, t);
  if (sim) {
    for (const [r, c] of [[13, C.blueD], [10, C.water]] as const) { g.fillStyle = c; g.beginPath(); for (const { b, u } of sim.dyn) if (u.kind === 'drop') { const p = b.getPosition(); g.moveTo(p.x * S + r, p.y * S); g.arc(p.x * S, p.y * S, r, 0, 7); } g.fill(); }
    g.fillStyle = C.waterL; g.beginPath(); for (const { b, u } of sim.dyn) if (u.kind === 'drop') { const p = b.getPosition(); g.moveTo(p.x * S, p.y * S - 3); g.arc(p.x * S - 3, p.y * S - 3, 3.5, 0, 7); } g.fill();
  }
  for (const p of parts) if (p !== skip && p.def.free) drawInst(g, p, t);
}
export function trayBox(g: G, x: number, y: number, w: number, h: number) { box(g, x, y + 5, w, h, 26, C.ink, 0); box(g, x, y, w, h, 26, C.cream); }
