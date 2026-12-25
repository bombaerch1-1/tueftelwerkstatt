import { rng, type Rng } from '../core/util';
import { audit, run } from './check';
import { FAMILY, PARTS } from './parts';
import type { MachineLevel } from './puzzle';
import { FLOOR, Sim, inst, type Placed } from './sim';
import type { Drop } from './fluid';

/** Baut Kettenreaktionen Schritt für Schritt entlang der echten Flugbahn. Nur Entwicklungswerkzeug (tools/mine.mjs). */
interface TP { x: number; y: number; vx: number; vy: number; t: number }
const boxOf = (id: string) => { const d = PARTS[id]; return d.id === 'lift' ? { w: 140, h: 60 } : d; };
const clash = (id: string, x: number, y: number, all: Placed[], pad = 8) => { const a = boxOf(id), k = (d: string) => (PARTS[d].thin && !['funnel', 'curveR', 'curveL'].includes(d) ? 0.82 : 1); return all.some((q) => { const b = boxOf(q[0]); return Math.abs(q[1] - x) < (a.w * k(id) + b.w * k(q[0])) / 2 + pad && Math.abs(q[2] - y) < (a.h * k(id) + b.h * k(q[0])) / 2 + pad; }); };
const inside = (id: string, x: number, y: number) => { const d = boxOf(id); return x - d.w / 2 > 45 && x + d.w / 2 < 1155 && y - d.h / 2 > 122 && y + d.h / 2 <= FLOOR + 1; };
const snap = (v: number) => Math.round(v / 10) * 10;
function trace(p: Placed[], mover: number): TP[] {
  const s = new Sim(p.map(inst)), out: TP[] = [], m = s.parts[mover];
  if (m.def.cat === 'wasser') { // einem Tropfen folgen
    let d: Drop | undefined; while (s.t < 9) { s.step(); if (!d && s.t > 1) d = s.fluid.p[s.fluid.p.length - 1]; if (!d) continue; if (d.dead) break; out.push({ x: d.x, y: d.y, vx: (d.vx * 60) / 40, vy: (d.vy * 60) / 40, t: s.t }); } return out;
  }
  while (!s.over && s.t < 12) { s.step(); const b = m.bodies[m.def.id.startsWith('pend') ? 1 : 0]; if ((b?.getUserData() as any)?.dead) break; if (b) { const q = b.getPosition(), v = b.getLinearVelocity(); out.push({ x: q.x * 40, y: q.y * 40, vx: v.x, vy: v.y, t: s.t }); } }
  return out;
}
export function attempt(seed: string, tier: 1 | 2 | 3, use: Record<string, number>): MachineLevel | null {
  const r = rng(seed), P: Placed[] = [], chain: number[] = [];
  const pick = (ids: string[]) => { const w = ids.map((i) => 1 / (1 + (use[i] ?? 0))); let q = r.next() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < ids.length; i++) { q -= w[i]; if (q <= 0) return ids[i]; } return ids[0]; };
  const put = (id: string, x: number, y: number, pad = 8) => { x = snap(x); y = Math.min(snap(y), FLOOR - boxOf(id).h / 2); if (!inside(id, x, y) || clash(id, x, y, P, pad)) return false; P.push([id, x, y]); return true; };
  const mode = r.next() * (seed[0] === 'W' ? 0.24 : 1), water = mode < 0.24, air = mode >= 0.24 && mode < 0.31; let mover = 0;
  if (water) { if (!put('tap', r.int(140, 1060), r.int(170, 260))) return null; }
  else if (air) { if (!put('balloon', r.int(120, 1080), r.int(480, 600))) return null; }
  else {
    const b = pick(['steel', 'rubber', 'wood', 'bowl', 'duck', 'ping', 'rubber', 'steel', 'cart']), st = r.next(), d = r.pick([1, -1]), x = d > 0 ? r.int(100, 560) : r.int(640, 1100), y = r.int(150, 250), h = PARTS[b].h / 2 + 12;
    if (!put(b, x, y, 0)) return null;
    if (st < 0.25) { if (!put(d > 0 ? 'beltR' : 'beltL', x - d * 20, y + h + 24, -4)) return null; }
    else if (st < 0.42 && b !== 'cart') { if (!put('plank', x + d * 30, y + h + 4, -6) || !put(d > 0 ? 'pendR' : 'pendL', x - d * 40, y - 150 < 140 ? 140 : y - 150, -60)) return null; }
    else if (st < 0.56 || b === 'cart') { if (!put(d > 0 ? 'rampR' : 'rampL', x + d * 20, y + h + 30, -20)) return null; }
    else if (st < 0.68 && ['ping', 'rubber', 'wood', 'duck'].includes(b)) { if (!put('plank', x + d * 10, y + h + 2, -6) || !put(d > 0 ? 'fanR' : 'fanL', x - d * 150, y, -4)) return null; }
  }
  const n = tier === 1 ? r.int(1, 2) : tier === 2 ? r.int(2, 4) : r.int(4, 6); let tr = trace(P, mover), from = 0.25;
  for (let i = 0; i < n; i++) {
    let ok = false;
    for (let k = 0; k < 30 && !ok; k++) {
      const c = tr.filter((q) => q.t > from && q.y > 150 && q.y < 625 && Math.hypot(q.vx, q.vy) > 0.8); if (!c.length) break;
      const q = c[Math.floor(r.next() ** 2.2 * c.length)], d = q.vx > 0.3 ? 1 : q.vx < -0.3 ? -1 : r.pick([1, -1]), R = d > 0 ? 'R' : 'L', Q = d > 0 ? 'L' : 'R', rad = water ? 8 : 24;
      const id = water ? pick(['rampR', 'rampL', 'steepR', 'steepL', 'curveR', 'curveL', 'funnel', 'plank', 'short']) : air ? pick(['fanR', 'fanL', 'rampR', 'rampL', 'steepR', 'steepL', 'fanR', 'fanL'])
        : pick(['ramp' + R, 'ramp' + Q, 'steep' + R, 'curve' + R, 'belt' + R, 'belt' + Q, 'tramp', 'tramp' + R, 'tramp' + Q, 'fanU', 'fan' + R, 'bumper', 'plank', 'cannon' + R, 'cannon' + Q, 'seesaw', 'funnel', 'cross', 'mixer', 'magnet', 'long', 'short', 'wall', 'block', 'dominos']);
      const D = PARTS[id]; let x = q.x, y = q.y + rad + 14; const base = id.slice(0, -1);
      if (base === 'ramp' || base === 'steep') { x += (id.endsWith('R') ? 1 : -1) * r.int(0, 60); y += 14; }
      else if (base === 'curve') { x += (id.endsWith('R') ? 1 : -1) * 50; y += 30; }
      else if (base === 'belt') { x += d * r.int(0, 70); y += 12; } else if (id.startsWith('tramp')) { y = q.y + rad + 28; x += r.int(-20, 20); } else if (id === 'plank' || id === 'long') x += d * r.int(20, 80);
      else if (id === 'fanU') y = q.y + r.int(100, 220); else if (id === 'fanR' || id === 'fanL') { x = q.x + (id === 'fanR' ? -1 : 1) * r.int(100, 200); y = q.y; }
      else if (id === 'bumper' || id === 'block' || id === 'magnet') { x += d * r.int(0, 60); y = q.y + r.int(-30, 80); } else if (id === 'wall') { x += d * 40; y = q.y; } else if (base === 'cannon') y = q.y + 40; else if (id === 'funnel') y = q.y + 60; else if (id === 'seesaw') x += r.pick([-70, 70]); else if (id === 'cross' || id === 'mixer') { x += r.int(-50, 50); y = q.y + 80; } else if (id === 'dominos') { x += d * 110; y = FLOOR - 45; }
      if (!put(id, x, y)) continue;
      const nt = trace(P, mover), a = nt[nt.length - 1], b = tr[tr.length - 1]; if (!a || !b || Math.hypot(a.x - b.x, a.y - b.y) < 60 && nt.length > tr.length * 0.9 && nt.length < tr.length * 1.1) { P.pop(); continue; }
      chain.push(P.length - 1); tr = nt; from = q.t + 0.2; ok = true; if (id.startsWith('cannon')) from += 0.9;
    }
    if (!ok) { if (i >= tier) break; return null; }
  }
  // Ziel auf der Bahn
  const late = tr.filter((q) => q.t > from + 0.15); if (late.length < 4) return null; let done = false;
  const combo = (bx: number, by: number) => {
    const c = pick(tier === 1 ? ['lamp', 'rocket', 'radio', 'robo'] : ['lamp', 'rocket', 'radio', 'robo', '+flower', '+bucket', '+fire', '+solar', '+ping', '+lift', '+wind']);
    for (let k = 0; k < 16; k++) {
      const x = snap(bx + r.int(-240, 240)), y = snap(by - r.int(0, 260)), d = r.pick([1, -1]), R = d > 0 ? 'R' : 'L'; let S: Placed[];
      const fl = (id: string) => FLOOR - PARTS[id].h / 2;
      if (c[0] !== '+') S = [[c, x, c === 'lamp' && r.next() < 0.5 ? y : fl(c)]];
      else if (c === '+solar') S = [['lamp', x, y], ['solar', x + d * r.int(150, 260), y + r.int(-60, 60)], [r.pick(['radio', 'robo', 'rocket']), x + d * r.int(300, 420), 0]].map((q, i) => (i === 2 ? [q[0], q[1], fl(q[0] as string)] : q)) as Placed[];
      else if (c === '+ping') S = [['plank', x, y], ['ping', x - d * 20, y - 30], [d > 0 ? 'efanR' : 'efanL', x - d * 160, y - 40], ['basket', x + d * r.int(150, 330), 610]];
      else if (c === '+lift') S = [['lift', x, 610], ['rubber', x - 20, 585], ['long', x + 230, 440], ['basket', x + r.int(420, 480), 610]];
      else if (c === '+wind') S = [['efanR', x, y], ['windwheel', x + r.int(150, 260), y], ['robo', x + r.int(230, 330), fl('robo')]];
      else { const g = c.slice(1); S = [['etap', x, y], [g, x + r.int(-10, 25), fl(g)]]; }
      const q0 = P.length; let ok = true; for (const s of S) { const near = c === '+ping' || c === '+lift'; const sn: Placed = [s[0], snap(s[1]), Math.min(snap(s[2]), FLOOR - boxOf(s[0]).h / 2)]; if (!inside(...sn) || clash(...sn, near ? P.slice(0, q0) : P, 6)) { ok = false; break; } P.push(sn); }
      if (ok && run(P) !== null) return true; P.length = q0;
    } return false;
  };
  const base0 = P.length;
  for (let tries = 0; tries < 6 && !done; tries++) {
  P.length = base0;
  if (water) { const q = late.filter((z) => z.y > 420); if (!q.length) continue; const z = q[q.length - 1]; const g = pick(tier === 1 ? ['bucket', 'flower', 'fire'] : ['bucket', 'flower', 'fire', 'waterwheel']); if (g === 'waterwheel') { const m = r.pick(late); if (!put(g, m.x + r.pick([-40, 40]), m.y + 90)) continue; const w = P[P.length - 1]; done = combo(w[1], w[2]); } else done = put(g, z.x, FLOOR - PARTS[g].h / 2); }
  else {
    const g = air ? pick(['star', 'bell', 'star']) : pick(tier === 1 ? ['star', 'basket', 'basket', 'bell', 'button', 'button', 'cat'] : ['star', 'basket', 'bell', 'button', 'button', 'button', 'button', 'star+']);
    if (g === 'star') { const q = r.pick(late.slice(late.length >> 2)); done = put('star', q.x, q.y); }
    else if (g === 'star+') { const q = r.pick(late), w = r.pick(tr.filter((z) => z.t > 0.3)); done = put('star', q.x, q.y) && put('star', w.x, w.y); }
    else if (g === 'basket') { const q = late.filter((z) => z.vy > 1 && z.y > 380 && Math.abs(z.vx) < 7); if (!q.length) continue; const z = r.pick(q); done = put('basket', z.x + z.vx * 4, z.y > 520 ? 610 : Math.min(610, z.y + 60)); }
    else if (g === 'bell' || g === 'cat') { const q = r.pick(late), l = Math.hypot(q.vx, q.vy) || 1; done = put(g, q.x + (q.vx / l) * 60, g === 'cat' ? 610 : q.y + (q.vy / l) * 60); }
    else { const q = late.filter((z) => z.y > 440 && z.y < 640 && z.vy > -1); if (!q.length) continue; const z = r.pick(q); if (put('button', z.x, z.y > 560 ? 633 : z.y + 40)) { const b = P[P.length - 1]; done = combo(b[1], b[2]); } }
  }
  if (done && run(P) === null) done = false;
  }
  if (!done) return null;
  // Lösungsteile auswählen: nur wirklich notwendige
  const need = chain.filter((i) => run(P.filter((_, k) => k !== i)) === null); const want = tier === 1 ? r.int(1, 2) : tier === 2 ? r.int(2, 3) : r.int(3, 4); if (need.length < Math.min(want, 2)) return null;
  const sol = r.shuffle(need).slice(0, want); let f = P.filter((_, i) => !sol.includes(i)); const s = sol.map((i) => P[i]);
  // unnötige feste Teile entfernen
  for (const q of f.slice()) { if (PARTS[q[0]].goal) continue; const g = f.filter((z) => z !== q); const t = run([...g, ...s]); if (t !== null && run(g) === null) f = g; }
  if (tier < 3) for (let i = 0; i < s.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(s[i][1] - s[j][1], s[i][2] - s[j][2]) < 125) return null;
  const l: MachineLevel = { f, s }; if (audit(l, seed, 6)) return null;
  const pool = ['plank', 'rampR', 'rampL', 'tramp', 'fanU', 'beltR', 'funnel', 'bumper', 'magnet', 'curveR', 'block', 'cannonR'].filter((i) => !s.some((q) => FAMILY(q[0]).includes(i)));
  if (tier > 1) { l.x = r.shuffle(pool).slice(0, tier === 2 ? r.int(0, 1) : r.int(1, 2)); if (tier === 2) { l.o = []; for (let k = 0; k < 20 && l.o.length < l.x.length; k++) { const x = snap(r.int(120, 1080)), y = snap(r.int(220, 560)); if (!clash('block', x, y, P, 30)) l.o.push([x, y]); } if (l.o.length < l.x.length) { l.x = []; l.o = []; } } }
  return l;
}
/** Gefühlte Güte: lange, abwechslungsreiche Wege mit Kettenreaktion. */
export function score(l: MachineLevel): number { const all = [...l.f, ...l.s], t = run(all) ?? 0, k = new Set(all.map((q) => q[0])).size; const xs = all.map((q) => q[1]); return k * 1.2 + l.s.length * 1.5 + Math.min(t, 7) + (Math.max(...xs) - Math.min(...xs)) / 250; }
