import type { G, View } from '../core/types';
import { C, at, box, circle, line } from '../core/art';
import { FLOOR, S, links, portAt, portsOf, type Inst, type Port, type Sim, type Wire } from './sim';
import { drawWater } from './fluid';

/** Zeichnet Kabel, Teile und Wasser – gemeinsam für Rätsel und freie Werkstatt. */
export function drawInst(g: G, it: Inst, t: number, x = it.x, y = it.y, k = 1) {
  const b = it.def.free ? it.bodies[0] : undefined;
  if (b && !b.getWorld?.()) return;
  if (it.def.free && it.bodies.length && (b!.getUserData() as any)?.dead) return;
  if (b) { if (!b.isActive()) return; const p = b.getPosition(); at(g, p.x * S, p.y * S, () => it.def.draw(g, it, t), b.getAngle(), k); } else at(g, x, y, () => it.def.draw(g, it, t), 0, k);
}
/** Kabel hängen durch; an Buchsen gesteckte kommen seitlich heraus. */
const bend = (A: { x: number; y: number }, B: { x: number; y: number }, k: number) => ({ x: (A.x + B.x) / 2, y: Math.max(A.y, B.y) + 34 + Math.abs(A.x - B.x) * 0.08 + k });
export const cableAt = (A: { x: number; y: number }, B: { x: number; y: number }, q: number, k = 0) => { const m = bend(A, B, k), r = 1 - q; return { x: r * r * A.x + 2 * r * q * m.x + q * q * B.x, y: r * r * A.y + 2 * r * q * m.y + q * q * B.y }; };
export function drawCable(g: G, A: { x: number; y: number }, B: { x: number; y: number }, on: boolean, t: number, col: string = C.red, k = 0) {
  const m = bend(A, B, k); g.beginPath(); g.moveTo(A.x, A.y); g.quadraticCurveTo(m.x, m.y, B.x, B.y); g.lineCap = 'round'; g.lineWidth = 10; g.strokeStyle = C.ink; g.stroke(); g.lineWidth = 5; g.strokeStyle = on ? C.yellow : col; g.stroke();
  if (on) for (let i = 0; i < 4; i++) { const p = cableAt(A, B, (t * 1.2 + i / 4) % 1, k); circle(g, p.x, p.y, 6, '#fffbe0', 2); }
}
export function drawWires(g: G, w: Wire[], t: number, pos: (i: Inst) => { x: number; y: number } = (i) => i, ports = false) {
  for (const [a, b, p] of w) { const A = pos(a), B = pos(b); if (ports) drawCable(g, portAt({ x: A.x, y: A.y, def: a.def }, 'o'), portAt({ x: B.x, y: B.y, def: b.def }, p ?? 'i'), a.on, t, p === 'c' ? C.blue : C.red); else drawCable(g, A, B, a.on, t); }
}
const PORT: Record<Port, string> = { o: C.yellow, i: C.green, c: C.blue };
export function drawPorts(g: G, parts: Inst[], t: number, want?: (i: Inst, p: Port) => boolean) {
  for (const i of parts) for (const p of portsOf(i.def)) { const q = portAt(i, p), hot = want?.(i, p); if (hot) circle(g, q.x, q.y, 27 + Math.sin(t * 7) * 4, 'rgba(255,243,168,.75)', 0); circle(g, q.x, q.y, 16, PORT[p], 5); circle(g, q.x, q.y, 6, C.ink, 0); }
}
export function drawRoom(g: G, v: View, wall: string, floor: string = C.woodD) {
  g.fillStyle = wall; g.fillRect(v.x, v.y, v.w, v.h);
  // Lochwand: ruhig, damit Bauteile klar hervortreten
  g.fillStyle = 'rgba(29,58,69,.10)'; for (let x = Math.floor(v.x / 60) * 60; x < v.x + v.w; x += 60) for (let y = Math.floor(v.y / 60) * 60 + 20; y < FLOOR - 10; y += 60) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
  g.fillStyle = floor; g.fillRect(v.x, FLOOR, v.w, v.y + v.h - FLOOR); line(g, [v.x, FLOOR + 2, v.x + v.w, FLOOR + 2], C.ink, 5);
}
export function drawScene(g: G, parts: Inst[], sim: Sim | null, t: number, skip?: Inst | null, drag?: { x: number; y: number }, own?: Wire[]) {
  const pos = (i: Inst) => (i === skip && drag ? drag : i);
  const lk = sim ? sim.wires : links(parts.map((p) => (p === skip && drag ? Object.assign(Object.create(p), { x: drag.x, y: drag.y, __o: p }) : p)) as Inst[]);
  drawWires(g, own ?? (lk as Wire[]), t, pos, !!own);
  for (const p of parts) if (p !== skip && !p.def.free) drawInst(g, p, t);
  if (sim) {
    drawWater(g, sim);
  }
  for (const p of parts) if (p !== skip && p.def.free) drawInst(g, p, t);
}
export function trayBox(g: G, x: number, y: number, w: number, h: number) { box(g, x, y + 5, w, h, 26, C.ink, 0); box(g, x, y, w, h, 26, C.cream); }
