import type { G, Gesture, Pt } from '../../core/types';
import { C, at, box, circle, gear, glow, line, poly, robot, rr, star, ink } from '../../core/art';
import { dist } from '../../core/util';
import { Act, Make, Shape, dragG, plank, shape, smiley, tapG } from './common';

const CELL = 44, RAD = 66;
interface Cell { x: number; y: number; done: boolean; zone: number; j: number }
function cellsIn(inside: (x: number, y: number) => number, x0: number, y0: number, x1: number, y1: number): Cell[] {
  const out: Cell[] = [];
  for (let y = y0 + CELL / 2; y < y1; y += CELL) for (let x = x0 + CELL / 2; x < x1; x += CELL) { const z = inside(x, y); if (z >= 0) out.push({ x, y, done: false, zone: z, j: (x * 7 + y * 13) % 11 }); }
  return out;
}
const segDist = (p: Pt, a: Pt, b: Pt) => {
  const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy;
  const k = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)) : 0;
  return Math.hypot(p.x - a.x - dx * k, p.y - a.y - dy * k);
};
/** Zickzack-Weg über die noch offenen Felder. */
function zigzag(open: Cell[]): Pt[] {
  const rows = new Map<number, number[]>();
  for (const c of open) { const k = Math.floor(c.y / (CELL * 2)); (rows.get(k) ?? rows.set(k, []).get(k)!).push(c.x, c.y); }
  const path: Pt[] = []; let flip = false;
  for (const k of [...rows.keys()].sort((a, b) => a - b).slice(0, 5)) {
    const v = rows.get(k)!, xs = v.filter((_, i) => !(i % 2)), ys = v.filter((_, i) => i % 2);
    const y = (Math.min(...ys) + Math.max(...ys)) / 2, a = { x: Math.min(...xs), y }, b = { x: Math.max(...xs), y };
    path.push(...(flip ? [b, a] : [a, b])); flip = !flip;
  }
  return path;
}

/** Schmutziges Fenster / Zahnrad blank putzen. */
export const wipe: Make = (ctx, n, tier, r) => {
  const isGear = (n + tier) % 2 === 1 && tier > 1;
  const W2 = CELL * (tier === 1 ? (n ? 13 : 10) : 18), H2 = CELL * (tier === 1 ? (n ? 10 : 8) : 11), cx = 600, cy = 445;
  const inside = (x: number, y: number) => isGear ? (Math.hypot(x - cx, y - cy) < 262 ? 0 : -1) : 0;
  const cells = cellsIn(inside, cx - W2 / 2, cy - H2 / 2, cx + W2 / 2, cy + H2 / 2);
  const spots = Array.from({ length: 14 }, () => ({ x: r.int(-W2 / 2 + 40, W2 / 2 - 40), y: r.int(-H2 / 2 + 40, H2 / 2 - 40), s: r.int(12, 34) }));
  let held = false, last: Pt = { x: 0, y: 0 }, finger: Pt = { x: 1050, y: 700 }, cleared = 0, snd = 0, t = 0;
  const ratio = () => cells.filter((c) => c.done).length / cells.length;
  const finished = () => cleared === 1;
  const rub = (a: Pt, b: Pt) => {
    let hit = 0;
    for (const c of cells) if (!c.done && segDist(c, a, b) < RAD) { c.done = true; hit++; }
    if (hit) { snd += hit; if (snd > 5) { snd = 0; ctx.sfx.splash(); ctx.fx.drops(b.x, b.y, 3, C.waterL); } }
    if (!finished() && ratio() >= 0.93) { cleared = 1; for (const c of cells) c.done = true; ctx.sfx.good(); ctx.fx.sparks(cx, cy, 24, C.white); }
  };
  return {
    update(dt) { t += dt; },
    done: finished,
    down(p) { if (finished() || Math.abs(p.x - cx) > W2 / 2 + 70 || Math.abs(p.y - cy) > H2 / 2 + 70) return false; held = true; last = finger = p; rub(p, p); ctx.sfx.pick(); return true; },
    move(p) { if (!held) return; rub(last, p); last = finger = p; },
    up() { held = false; },
    hint() { const open = cells.filter((c) => !c.done); if (!open.length) return null; const z = zigzag(open); return dragG(...(z.length > 1 ? z : [z[0], z[0]])); },
    draw(g, _t, k) {
      if (isGear) {
        gear(g, cx, cy, 300, 16, k * 1.6, C.yellow, 8, 46);
        circle(g, cx, cy, 130, C.cream, 6); smiley(g, cx, cy, 190, k > 0);
      } else {
        box(g, cx - W2 / 2 - 30, cy - H2 / 2 - 30, W2 + 60, H2 + 60, 30, C.woodD);
        box(g, cx - W2 / 2, cy - H2 / 2, W2, H2, 12, C.sky);
        circle(g, cx - W2 / 2 + 80, cy - H2 / 2 + 80, 46, C.yellow);
        g.beginPath(); g.ellipse(cx, cy + H2 / 2 - 6, W2 / 2 - 6, 80, 0, Math.PI, 0); ink(g, C.green, 5);
        robot(g, cx + (k ? Math.sin(t * 2) * 60 : 0), cy + H2 / 2 - 40, Math.min(280, H2 * 0.72), t, k ? 1 : 0);
      }
      g.save(); if (!isGear) { rr(g, cx - W2 / 2, cy - H2 / 2, W2, H2, 12); g.clip(); }
      for (const c of cells) if (!c.done) circle(g, c.x + (c.j - 5), c.y + ((c.j * 3) % 7) - 3, 33 + (c.j % 4) * 2, c.j % 3 ? '#8d7258' : '#7b6049', 0);
      for (const s of spots) if (cells.some((c) => !c.done && Math.hypot(c.x - cx - s.x, c.y - cy - s.y) < 50) && (!isGear || Math.hypot(s.x, s.y) < 230)) circle(g, cx + s.x, cy + s.y, s.s, '#64503c', 0);
      g.restore();
      if (!isGear) { line(g, [cx - W2 / 2 + 20, cy - H2 / 2 + 110, cx - W2 / 2 + 110, cy - H2 / 2 + 20], 'rgba(255,255,255,.7)', 12); rr(g, cx - W2 / 2, cy - H2 / 2, W2, H2, 12); ink(g, null, 6); }
      // Schwamm
      const q = held ? finger : { x: 1085, y: 700 };
      at(g, q.x, q.y, () => { box(g, -65, -40, 130, 80, 24, C.yellow); box(g, -65, 18, 130, 26, 10, C.green); for (const [a, b] of [[-30, -16], [12, -4], [34, -22], [-8, 2]]) circle(g, a, b, 6, C.yellowD, 0); }, held ? Math.sin(t * 20) * 0.08 : -0.2);
      if (k) for (let i = 0; i < 6; i++) star(g, cx + Math.cos(i + t) * W2 * 0.4, cy + Math.sin(i * 2.4) * H2 * 0.4, 14 + Math.sin(t * 8 + i) * 8, C.white, 3);
    },
  };
};

/** Roboter mit der Sprühdose anmalen. Stufe 3: richtige Farbe (mit Zeichen) wählen. */
export const paint: Make = (ctx, n, tier) => {
  const COLS = [C.red, C.blue, C.yellow], MARK: Shape[] = ['round', 'square', 'triangle'];
  const rects = [
    [{ x: 420, y: 320, w: 360, h: 240 }],
    [{ x: 450, y: 160, w: 300, h: 180 }, { x: 420, y: 380, w: 360, h: 240 }],
    [{ x: 450, y: 160, w: 300, h: 180 }, { x: 420, y: 370, w: 360, h: 230 }, { x: 420, y: 630, w: 360, h: 100 }],
  ];
  const parts = rects[tier === 1 ? Math.min(1, n) : 2];
  const want = parts.map((_, i) => (tier === 3 ? (i + n) % 3 : tier === 2 ? (n + 1) % 3 : n % 3));
  const inside = (x: number, y: number) => parts.findIndex((q) => x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h);
  const cells = cellsIn(inside, 420, 160, 780, 730);
  const pots = tier === 3 ? [0, 1, 2] : [];
  let color = tier === 3 ? -1 : want[0], held = false, last: Pt = { x: 0, y: 0 }, finger: Pt = { x: 980, y: 600 }, snd = 0, t = 0;
  const full = parts.map(() => false);
  const done = () => full.every(Boolean);
  const potY = (i: number) => 250 + i * 190;
  const spray = (a: Pt, b: Pt) => {
    for (const c of cells) if (!c.done && want[c.zone] === color && segDist(c, a, b) < RAD) c.done = true;
    snd += dist(a, b) + 6; if (snd > 70) { snd = 0; ctx.sfx.whoosh(); if (color >= 0) ctx.fx.puff(b.x, b.y, 2, COLS[color]); else ctx.sfx.nope(); }
    parts.forEach((_, i) => {
      if (full[i]) return; const z = cells.filter((c) => c.zone === i);
      if (z.filter((c) => c.done).length / z.length >= 0.92) { full[i] = true; for (const c of z) c.done = true; ctx.sfx.good(); ctx.fx.sparks(parts[i].x + parts[i].w / 2, parts[i].y + parts[i].h / 2, 18); }
    });
  };
  return {
    update(dt) { t += dt; },
    done,
    down(p) {
      for (const i of pots) if (Math.abs(p.x - 140) < 85 && Math.abs(p.y - potY(i)) < 90) { color = i; ctx.sfx.pick(); ctx.sfx.splash(); ctx.fx.drops(140, potY(i) - 40, 8, COLS[i]); return true; }
      if (done() || p.x < 300 || p.x > 900) return false;
      held = true; last = finger = p; spray(p, p); return true;
    },
    move(p) { if (!held) return; spray(last, p); last = finger = p; },
    up() { held = false; },
    hint(): Gesture | null {
      const z = full.findIndex((f) => !f); if (z < 0) return null;
      if (color !== want[z]) return tapG(140, potY(want[z]));
      const path = zigzag(cells.filter((c) => c.zone === z && !c.done)); return dragG(...(path.length > 1 ? path : [path[0], path[0]]));
    },
    draw(g, _t, k) {
      plank(g, 320, 700, 560, 70);
      const hasHead = parts.length > 1;
      at(g, 0, k ? -Math.abs(Math.sin(t * 6)) * 20 : 0, () => {
        if (!hasHead) { box(g, 500, 170, 200, 140, 40, C.cream); smiley(g, 600, 240, 110, k > 0); line(g, [600, 170, 600, 140], C.ink, 8); circle(g, 600, 135, 16, C.yellow); }
        if (parts.length < 3) { for (const d of [-1, 1]) box(g, 600 + d * 90 - 45, 610, 90, 90, 20, C.metal); }
        for (const d of [-1, 1]) { const ax = 600 + d * 215, ay = hasHead ? 420 : 350; line(g, [600 + d * 170, ay, ax, ay + (k ? -110 : 110)], C.ink, 36); line(g, [600 + d * 170, ay, ax, ay + (k ? -110 : 110)], C.metal, 24); circle(g, ax, ay + (k ? -110 : 110), 30, C.metalD); }
        parts.forEach((q, i) => {
          box(g, q.x, q.y, q.w, q.h, 40, C.white, 0);
          g.save(); rr(g, q.x, q.y, q.w, q.h, 40); g.clip();
          for (const c of cells) if (c.zone === i && c.done) circle(g, c.x, c.y, 34, COLS[want[i]], 0);
          g.restore();
          rr(g, q.x, q.y, q.w, q.h, 40); ink(g, null, 7);
          if (!full[i]) shape(g, MARK[want[i]], q.x + q.w / 2, q.y + q.h / 2, Math.min(36, q.h * 0.3), 'rgba(29,58,69,.14)', 5);
        });
        if (full[0]) { const q = parts[0]; if (hasHead) smiley(g, 600, q.y + q.h / 2, 150, true); else gear(g, 600, q.y + q.h / 2, 60, 9, t, C.metal); }
        if (parts.length > 1 && full[1]) gear(g, 600, parts[1].y + parts[1].h / 2, 55, 9, t, C.metal);
      });
      for (const i of pots) {
        const y = potY(i); if (color === i) glow(g, 140, y, 130, '255,255,255', 1);
        box(g, 80, y - 55, 120, 125, 20, C.metal); box(g, 74, y - 68, 132, 32, 14, COLS[i]); shape(g, MARK[i], 140, y + 20, 30, COLS[i], 5);
      }
      // Sprühdose
      const q = held ? finger : { x: 980, y: 610 };
      at(g, q.x + 55, q.y + 70, () => {
        const col = color < 0 ? C.metal : COLS[color];
        box(g, -34, -50, 68, 130, 20, col); box(g, -20, -72, 40, 24, 8, C.metalD); box(g, -30, -84, 22, 16, 5, C.dark); if (color >= 0) shape(g, MARK[color], 0, 12, 18, C.cream, 4);
      }, -0.5);
      if (held && color >= 0) for (let i = 0; i < 7; i++) circle(g, q.x + Math.sin(t * 40 + i * 2) * 30, q.y + Math.cos(t * 33 + i * 3) * 30, 6, COLS[color], 0);
      if (k) for (let i = 0; i < 6; i++) star(g, i < 3 ? 260 : 950, 220 + (i % 3) * 190 + Math.sin(t * 5 + i) * 20, 28);
    },
  };
};

/** Einer Strecke folgen: Zug auf Schienen oder Lötkolben auf der Leiterbahn. */
export const trace: Make = (ctx, n, tier, r) => {
  const solder = (n + tier) % 2 === 0;
  let ctrl: Pt[];
  if (tier === 1) ctrl = n === 0 ? [{ x: 230, y: 450 }, { x: 930, y: 450 }] : [{ x: 200, y: 580 }, { x: 450, y: 300 }, { x: 750, y: 580 }, { x: 980, y: 320 }];
  else if (tier === 2) { const hi = r.int(220, 280), lo = r.int(580, 650); ctrl = [{ x: 160, y: lo }, { x: 300, y: hi }, { x: 500, y: hi + 40 }, { x: 590, y: lo }, { x: 800, y: lo - 30 }, { x: 870, y: hi }, { x: 1030, y: hi + r.int(20, 200) }]; if (n % 2) ctrl = ctrl.map((p) => ({ x: p.x, y: 870 - p.y })); }
  else { ctrl = [{ x: 150, y: 660 }, { x: 160, y: 240 }, { x: 440, y: 220 }, { x: 430, y: 520 }, { x: 640, y: 640 }, { x: 780, y: 460 }, { x: 640, y: 250 }, { x: 920, y: 210 }, { x: 1040, y: 430 }, { x: 950, y: 660 }]; if (n % 2) ctrl = ctrl.map((p) => ({ x: 1200 - p.x, y: p.y })); if (n % 4 > 1) ctrl = ctrl.map((p) => ({ x: p.x, y: 880 - p.y })); }
  // weiche Kurve (Catmull-Rom), in 8er-Schritten abgetastet
  const raw: Pt[] = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const a = ctrl[Math.max(0, i - 1)], b = ctrl[i], c = ctrl[i + 1], d = ctrl[Math.min(ctrl.length - 1, i + 2)];
    for (let s = 0; s < 40; s++) { const u = s / 40, u2 = u * u, u3 = u2 * u; const f = (p0: number, p1: number, p2: number, p3: number) => 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (3 * p1 - p0 - 3 * p2 + p3) * u3); raw.push({ x: f(a.x, b.x, c.x, d.x), y: f(a.y, b.y, c.y, d.y) }); }
  }
  raw.push(ctrl[ctrl.length - 1]);
  const pts: Pt[] = [raw[0]];
  for (const p of raw) while (dist(pts[pts.length - 1], p) >= 8) { const q = pts[pts.length - 1], d = dist(q, p); pts.push({ x: q.x + ((p.x - q.x) * 8) / d, y: q.y + ((p.y - q.y) * 8) / d }); }
  const end = pts.length - 1;
  let at0 = 0, held = false, snd = 0, t = 0;
  const step = (p: Pt) => {
    let best = -1, bd = 85;
    for (let i = at0; i <= Math.min(end, at0 + 15); i++) { const d = dist(p, pts[i]); if (d <= bd) { bd = d; best = i; } }
    if (best > at0) {
      snd += best - at0; at0 = best;
      if (snd > 8) { snd = 0; ctx.sfx.note(Math.floor((at0 / end) * 9)); if (solder) ctx.fx.sparks(pts[at0].x, pts[at0].y, 5, C.orange); else ctx.fx.puff(pts[at0].x, pts[at0].y - 50, 1); }
      if (at0 >= end - 2) { at0 = end; ctx.sfx.good(); if (!solder) ctx.sfx.bell(); else ctx.sfx.power(); }
    }
  };
  const draw = (g: G, from: number, to: number, col: string, w: number) => {
    if (to <= from) return; const a: number[] = []; for (let i = from; i <= to; i += 2) a.push(pts[i].x, pts[i].y); a.push(pts[to].x, pts[to].y); line(g, a, col, w);
  };
  return {
    update(dt) { t += dt; },
    done: () => at0 === end,
    down(p) { if (at0 === end || dist(p, pts[at0]) > 130) return false; held = true; ctx.sfx.pick(); step(p); return true; },
    move(p) { if (held && at0 < end) step(p); },
    up() { held = false; },
    hint() {
      if (at0 === end) return null; const path: Pt[] = [pts[at0]];
      for (let i = at0 + 7; path.length < 14; i += 7) { path.push(pts[Math.min(i, end)]); if (i >= end) break; }
      return dragG(...path);
    },
    draw(g, _t, k) {
      const goal = pts[end];
      if (solder) {
        box(g, 50, 140, 1100, 630, 40, C.greenD);
        for (let i = 0; i < 16; i++) { circle(g, 90 + (i % 8) * 145, i < 8 ? 165 : 745, 10, C.yellow, 4); }
        draw(g, 0, end, C.ink, 80); draw(g, 0, end, '#cfe8d5', 66);
        g.setLineDash([6, 20]); draw(g, 0, end, C.greenD, 8); g.setLineDash([]);
        draw(g, 0, at0, C.ink, 40); draw(g, 0, at0, C.yellow, 28); draw(g, 0, at0, C.glow, 8);
        box(g, pts[0].x - 40, pts[0].y - 40, 80, 80, 16, C.red); poly(g, [pts[0].x + 6, pts[0].y - 26, pts[0].x - 18, pts[0].y + 6, pts[0].x, pts[0].y + 6, pts[0].x - 6, pts[0].y + 28, pts[0].x + 18, pts[0].y - 6, pts[0].x, pts[0].y - 6], C.yellow, 3);
        if (at0 === end) glow(g, goal.x, goal.y, 190);
        circle(g, goal.x, goal.y, 62, at0 === end ? '#ffe45c' : C.cream, 7); smiley(g, goal.x, goal.y, 90, at0 === end);
      } else {
        draw(g, 0, end, C.ink, 82); draw(g, 0, end, C.paper, 70);
        for (let i = 2; i < end; i += 5) { const a = pts[i - 1], b = pts[i + 1], ang = Math.atan2(b.y - a.y, b.x - a.x); at(g, pts[i].x, pts[i].y, () => box(g, -7, -36, 14, 72, 5, C.woodD, 3), ang); }
        for (const off of [-20, 20]) { const a: number[] = []; for (let i = 0; i <= end; i++) { const p = pts[Math.max(0, i - 1)], q = pts[Math.min(end, i + 1)], l = dist(p, q) || 1; a.push(pts[i].x - ((q.y - p.y) / l) * off, pts[i].y + ((q.x - p.x) / l) * off); } line(g, a, C.ink, 11); line(g, a, C.metal, 5); }
        draw(g, 0, at0, 'rgba(245,184,46,.45)', 60);
        // Bahnhof
        box(g, goal.x - 70, goal.y - 130, 140, 90, 12, C.cream); poly(g, [goal.x - 90, goal.y - 125, goal.x, goal.y - 180, goal.x + 90, goal.y - 125], C.red); star(g, goal.x, goal.y - 85, 24);
      }
      const p = pts[at0];
      if (held || at0 === 0) { g.globalAlpha = 0.5 + Math.sin(t * 5) * 0.25; circle(g, p.x, p.y, 70, null, 7, C.white); g.globalAlpha = 1; }
      if (solder) at(g, p.x, p.y, () => { poly(g, [0, 0, 16, -34, 34, -16], C.metal, 4); line(g, [26, -26, 80, -80], C.ink, 30); line(g, [26, -26, 80, -80], C.blue, 18); circle(g, 0, 0, 8 + Math.sin(t * 20) * 3, C.orange, 0); }, Math.sin(t * 2) * 0.05);
      else {
        const q = pts[Math.max(0, at0 - 3)], w = pts[Math.min(end, at0 + 3)], ang = Math.atan2(w.y - q.y, w.x - q.x), flip = Math.cos(ang) < 0;
        at(g, p.x, p.y, () => {
          box(g, -58, -30, 116, 46, 14, C.red); box(g, -54, -74, 50, 48, 10, C.blue); box(g, -46, -66, 32, 24, 6, C.sky, 4); box(g, 20, -58, 24, 30, 6, C.dark); box(g, 14, -68, 36, 14, 6, C.yellow);
          for (const x of [-32, 30]) { circle(g, x, 20, 20, C.dark); line(g, [x, 20, x + Math.cos(at0 / 2) * 15, 20 + Math.sin(at0 / 2) * 15], C.cream, 4); }
          circle(g, 40, -6, 17, C.cream, 4); smiley(g, 40, -6, 27);
        }, clamp2(flip ? ang - Math.PI : ang), flip ? -1 : 1, 1);
      }
      if (k) for (let i = 0; i < 5; i++) star(g, goal.x + Math.cos(t * 3 + i * 1.26) * 100, goal.y + Math.sin(t * 3 + i * 1.26) * 100, 18);
    },
  };
};
const clamp2 = (a: number) => Math.max(-0.7, Math.min(0.7, Math.atan2(Math.sin(a), Math.cos(a))));
