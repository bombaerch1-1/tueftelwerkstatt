import type { G, Gesture, Pt } from '../../core/types';
import { C, at, box, bulb, circle, gear, glow, line, poly, robot, rr, screw, star, ink } from '../../core/art';
import { Drag } from '../../core/ui';
import { clamp, dist } from '../../core/util';
import { Act, Make, SHAPES, SHAPE_COL, Shape, arrowArc, dragG, plank, shape, smiley } from './common';

/** Teile, die an ihren Platz gezogen werden (Bolzen, Schrauben sortieren, Kabel). */
interface Piece { home: Pt; cur: Pt; goal: number; in: boolean; shape: Shape; size: number }
function placing(ctx: Parameters<Make>[0], pieces: Piece[], targets: { at: Pt; shape: Shape; size: number }[], multi: boolean, render: (g: G, t: number, k: number, d: Drag<Piece>, used: number[]) => void): Act {
  const fits = (p: Piece, j: number) => targets[j].shape === p.shape && targets[j].size === p.size;
  const free = (j: number) => multi || !pieces.some((p) => p.in && p.goal === j);
  const d = new Drag<Piece>({
    pick: (q) => pieces.filter((p) => !p.in).map((p) => ({ p, d: dist(q, p.cur) })).filter((e) => e.d < 85).sort((a, b) => a.d - b.d)[0]?.p ?? null,
    pos: (p) => p.cur,
    drop: (p, q) => {
      const j = targets.map((t, j) => ({ j, d: dist(q, t.at) })).filter((e) => e.d < 120).sort((a, b) => a.d - b.d)[0]?.j;
      p.cur = q;
      if (j === undefined) { ctx.sfx.bump(); return; }
      if (fits(p, j) && free(j)) { p.in = true; p.goal = j; ctx.sfx.snap(); ctx.sfx.note(pieces.filter((x) => x.in).length); ctx.fx.sparks(targets[j].at.x, targets[j].at.y, 14); }
      else { p.cur = { ...p.home }; ctx.sfx.nope(); ctx.fx.puff(targets[j].at.x, targets[j].at.y); }
    },
  });
  let t = 0;
  return {
    update(dt) { t += dt; for (const p of pieces) if (!p.in && d.item !== p) { const k = Math.min(1, dt * 7); if (dist(p.cur, p.home) > 2) { p.cur = { x: p.cur.x + (p.home.x - p.cur.x) * k, y: p.cur.y + (p.home.y - p.cur.y) * k }; } } },
    done: () => pieces.every((p) => p.in),
    down: (p) => d.down(p), move: (p) => d.move(p), up: (p) => { d.up(p); },
    hint() {
      const p = pieces.find((x) => !x.in); if (!p) return null;
      const j = targets.findIndex((_, j) => fits(p, j) && free(j));
      return dragG({ ...p.cur }, targets[j].at);
    },
    draw(g, tt, k) { render(g, tt, k, d, pieces.filter((p) => p.in).map((p) => p.goal)); },
  };
}

export const bolts: Make = (ctx, n, tier, r) => {
  const count = tier === 1 ? 1 + (n > 0 ? 1 : 0) : tier === 2 ? 3 + Math.min(1, n) : 5;
  const kinds = r.shuffle(SHAPES).slice(0, count);
  const gap = Math.min(250, 1040 / count), X = (i: number) => 600 + (i - (count - 1) / 2) * gap;
  const targets = kinds.map((s, i) => ({ at: { x: X(i), y: 300 }, shape: s, size: 1 }));
  const order = r.shuffle(kinds.map((_, i) => i));
  const pieces = order.map((j, i) => ({ home: { x: X(i), y: 640 }, cur: { x: X(i), y: 640 }, goal: j, in: false, shape: kinds[j], size: 1 }));
  return placing(ctx, pieces, targets, false, (g, t, k, d, used) => {
    box(g, 70, 190, 1060, 230, 40, C.metalD); box(g, 70, 178, 1060, 225, 40, C.metal);
    for (const x of [105, 1095]) for (const y of [215, 370]) screw(g, x, y, 14, x + y);
    targets.forEach((q, j) => { circle(g, q.at.x, q.at.y, 80, C.cream, 5); shape(g, q.shape, q.at.x, q.at.y, 52, C.dark, 6); if (used.includes(j) === false) { g.globalAlpha = 0.35 + Math.sin(t * 4) * 0.15; shape(g, q.shape, q.at.x, q.at.y, 36, SHAPE_COL[q.shape], 0); g.globalAlpha = 1; } });
    plank(g, 90, 550, 1020, 190);
    const draw1 = (p: Piece) => {
      const q = p.in ? targets[p.goal].at : d.posOf(p);
      if (d.selected === p) glow(g, q.x, q.y, 110);
      at(g, q.x, q.y, () => { shape(g, p.shape, 0, p.in ? 0 : 8, 56, C.dark, 6); shape(g, p.shape, 0, 0, 56, SHAPE_COL[p.shape], 6); smiley(g, 0, p.shape === 'triangle' ? 12 : 0, 56, p.in); }, p.in && k ? Math.sin(t * 9 + p.goal) * 0.3 : 0, d.item === p ? 1.1 : 1);
    };
    pieces.filter((p) => d.item !== p).forEach(draw1); if (d.item) draw1(d.item);
  });
};

export const sort: Make = (ctx, n, tier, r) => {
  const boxes: { shape: Shape; size: number }[] = tier === 1 ? [{ shape: 'round', size: 1 }, { shape: n % 2 ? 'star' : 'square', size: 1 }]
    : tier === 2 ? r.shuffle(SHAPES).slice(0, 3).map((s) => ({ shape: s, size: 1 }))
    : (() => { const [a, b] = r.shuffle(SHAPES); return [{ shape: a, size: 1 }, { shape: a, size: 0.62 }, { shape: b, size: 1 }, { shape: b, size: 0.62 }]; })();
  const count = tier === 1 ? 2 + 2 * Math.min(1, n) : tier === 2 ? 6 : 8;
  const kinds = r.shuffle(Array.from({ length: count }, (_, i) => i % boxes.length));
  const gap = Math.min(270, 1060 / boxes.length), BX = (j: number) => 600 + (j - (boxes.length - 1) / 2) * gap;
  const targets = boxes.map((b, j) => ({ ...b, at: { x: BX(j), y: 640 } }));
  const cols = Math.min(count, 4), pieces = kinds.map((j, i) => {
    const h = { x: 600 + ((i % cols) - (cols - 1) / 2) * 230 + (Math.floor(i / cols) % 2) * 40 - 20, y: (count > 4 ? 215 : 300) + Math.floor(i / cols) * 190 };
    return { home: h, cur: { ...h }, goal: j, in: false, shape: boxes[j].shape, size: boxes[j].size };
  });
  const screwPic = (g: G, s: Shape, size: number, x: number, y: number, rot: number) => at(g, x, y, () => {
    const u = size;
    box(g, -13 * u, 10 * u, 26 * u, 66 * u, 6, C.metal); for (let i = 0; i < 4; i++) line(g, [-13 * u, (32 + i * 12) * u, 13 * u, (24 + i * 12) * u], C.ink, 3);
    shape(g, s, 0, 0, 48 * u, SHAPE_COL[s], 5); circle(g, 0, 0, 12 * u, C.cream, 4);
  }, rot);
  return placing(ctx, pieces, targets, true, (g, t, k, d) => {
    plank(g, 60, 135, 1080, count > 4 ? 380 : 340);
    targets.forEach((b, j) => {
      const w = gap - 24, x = BX(j);
      box(g, x - w / 2, 560, w, 190, 24, C.blueD); box(g, x - w / 2 + 14, 574, w - 28, 140, 18, C.sky);
      shape(g, b.shape, x, 640, 58 * b.size, 'rgba(29,58,69,.25)', 5);
      const inside = pieces.filter((p) => p.in && p.goal === j);
      inside.forEach((p, i) => screwPic(g, p.shape, p.size * 0.75, x + (i - (inside.length - 1) / 2) * 34, 645 - (k ? Math.abs(Math.sin(t * 8 + i)) * 30 : 0), (i % 2 ? 0.5 : -0.5)));
      shape(g, b.shape, x, 733, 16 * b.size, C.cream, 3);
    });
    const draw1 = (p: Piece) => { const q = d.posOf(p); if (d.selected === p) glow(g, q.x, q.y, 100); screwPic(g, p.shape, p.size, q.x, q.y, d.item === p ? 0 : -0.35); };
    pieces.filter((p) => !p.in && d.item !== p).forEach(draw1); if (d.item) draw1(d.item);
  });
};

export const cables: Make = (ctx, n, tier, r) => {
  const count = tier === 1 ? 1 + (n > 0 ? 1 : 0) : tier === 2 ? 3 : 4;
  const kinds = r.shuffle(SHAPES).slice(0, count);
  const Y = (i: number) => (count === 1 ? 450 : 205 + (i * 510) / (count - 1) * (count === 2 ? 0.7 : 1) + (count === 2 ? 70 : 0));
  let order = r.shuffle(kinds.map((_, i) => i));
  if (count > 1 && order.every((v, i) => v === i)) order = [...order.slice(1), order[0]];
  const targets = order.map((j, i) => ({ at: { x: 920, y: Y(i) }, shape: kinds[j], size: 1 }));
  const pieces = kinds.map((s, i) => ({ home: { x: 340, y: Y(i) }, cur: { x: 340, y: Y(i) }, goal: 0, in: false, shape: s, size: 1 }));
  return placing(ctx, pieces, targets, false, (g, t, k, d, used) => {
    box(g, 50, 140, 150, 630, 30, C.dark); box(g, 1000, 140, 150, 630, 30, C.blueD);
    targets.forEach((q, j) => {
      box(g, q.at.x - 52, q.at.y - 56, 130, 112, 22, C.metal); shape(g, q.shape, q.at.x, q.at.y, 34, C.ink, 4);
      const on = used.includes(j); line(g, [q.at.x + 78, q.at.y, 1060, q.at.y], C.ink, 10); bulb(g, 1075, q.at.y - 6, count > 3 ? 36 : 46, on);
    });
    const draw1 = (p: Piece) => {
      const i = pieces.indexOf(p), q = p.in ? targets[p.goal].at : d.posOf(p), col = SHAPE_COL[p.shape];
      const path = () => { g.beginPath(); g.moveTo(190, Y(i)); g.bezierCurveTo(330, Y(i) + 90, q.x - 200, q.y + 90, q.x - 30, q.y); };
      g.lineCap = 'round'; path(); g.lineWidth = 26; g.strokeStyle = C.ink; g.stroke(); path(); g.lineWidth = 16; g.strokeStyle = col; g.stroke();
      circle(g, 180, Y(i), 30, C.metal);
      if (d.selected === p) glow(g, q.x, q.y, 110);
      box(g, q.x - 62, q.y - 42, 90, 84, 22, col); if (!p.in) { box(g, q.x + 28, q.y - 24, 26, 14, 4, C.yellow); box(g, q.x + 28, q.y + 10, 26, 14, 4, C.yellow); }
      shape(g, p.shape, q.x - 17, q.y, 24, C.cream, 4);
      if (p.in && Math.sin(t * 9 + i) > 0.3) ctx.fx.ps.length < 40 && k && ctx.fx.sparks(q.x + 40, q.y, 2);
    };
    pieces.filter((p) => d.item !== p).forEach(draw1); if (d.item) draw1(d.item);
  });
};

/** Hebel und Schieber entlang einer Schiene zur Markierung ziehen. */
export const lever: Make = (ctx, n, tier, r) => {
  const count = tier === 1 ? 1 + (n > 0 ? 1 : 0) : tier === 2 ? 3 : 4;
  const gap = 1000 / count, TOP = 230, BOT = 620;
  const items = Array.from({ length: count }, (_, i) => {
    const goal = tier === 1 ? 1 : tier === 2 ? (i % 2 ? 0 : 1) : r.pick([0.25, 0.5, 0.75, 1]);
    let start = tier === 1 ? 0 : r.pick([0, 0.5, 1]); if (Math.abs(start - goal) < 0.3) start = goal > 0.5 ? 0 : 1;
    return { x: 600 + (i - (count - 1) / 2) * gap, v: start, goal, ok: false, shape: SHAPES[i] };
  });
  const Y = (v: number) => BOT - v * (BOT - TOP);
  type I = (typeof items)[0];
  const set = (a: I, p: Pt) => { a.v = clamp((BOT - p.y) / (BOT - TOP), 0, 1); };
  const d = new Drag<I>({
    pick: (p) => items.filter((a) => !a.ok).find((a) => Math.abs(p.x - a.x) < 90 && Math.abs(p.y - Y(a.v)) < 90) ?? null,
    pos: (a) => ({ x: a.x, y: Y(a.v) }),
    drop: (a, p) => {
      set(a, p);
      if (Math.abs(a.v - a.goal) < 0.13) { a.v = a.goal; a.ok = true; ctx.sfx.snap(); ctx.sfx.power(); ctx.fx.sparks(a.x, Y(a.v), 14); }
      else ctx.sfx.nope();
    },
  });
  return {
    update() {}, done: () => items.every((a) => a.ok),
    down: (p) => d.down(p), move: (p) => { d.move(p); if (d.active && d.item) { const v = d.item.v; set(d.item, d.at); if (Math.round(v * 8) !== Math.round(d.item.v * 8)) ctx.sfx.click(); } }, up: (p) => { d.up(p); },
    hint() { const a = items.find((q) => !q.ok); return a ? dragG({ x: a.x, y: Y(a.v) }, { x: a.x, y: Y(a.goal) }) : null; },
    draw(g, t, k) {
      for (const a of items) {
        const w = Math.min(190, gap - 30);
        box(g, a.x - w / 2, 150, w, 610, 34, C.metal); screw(g, a.x - w / 2 + 22, 172, 9); screw(g, a.x + w / 2 - 22, 172, 9, 2);
        rr(g, a.x - 17, TOP - 20, 34, BOT - TOP + 40, 17); ink(g, C.dark, 5);
        const gy = Y(a.goal);
        line(g, [a.x - w / 2 + 14, gy, a.x + w / 2 - 14, gy], C.ink, 14); line(g, [a.x - w / 2 + 14, gy, a.x + w / 2 - 14, gy], C.yellow, 7);
        const y = Y(a.v);
        if (d.selected === a) glow(g, a.x, y, 120);
        box(g, a.x - 62, y - 36, 124, 76, 30, a.ok ? C.green : C.red); line(g, [a.x - 36, y - 16, a.x + 36, y - 16], 'rgba(255,255,255,.6)', 7);
        smiley(g, a.x, y + 6, 54, a.ok);
        // Wirkung: Lampe oben je Hebel
        circle(g, a.x, 695, 38, a.ok ? '#ffe45c' : C.cream, 5); if (a.ok) glow(g, a.x, 695, 90); shape(g, a.shape, a.x, 695, 18, a.ok ? C.orange : C.metalD, 3);
      }
      if (k) for (let i = 0; i < 5; i++) star(g, 150 + i * 225, 135 + Math.sin(t * 6 + i) * 8, 18);
    },
  };
};

/** Im Kreis drehen: Kurbel, Ventil oder Schraube. */
interface Dial { x: number; y: number; r: number; need: number; dir: number; got: number; ang: number; ok: boolean }
function dials(ctx: Parameters<Make>[0], list: Dial[], render: (g: G, t: number, k: number) => void): Act {
  let held: Dial | null = null, last = 0, tick = 0;
  return {
    update() {}, done: () => list.every((a) => a.ok),
    down(p) {
      held = list.filter((a) => !a.ok).map((a) => ({ a, d: dist(p, a) })).filter((e) => e.d < e.a.r + 90).sort((a, b) => a.d - b.d)[0]?.a ?? null;
      if (!held) return false;
      last = Math.atan2(p.y - held.y, p.x - held.x); ctx.sfx.pick(); return true;
    },
    move(p) {
      const a = held; if (!a || a.ok || dist(p, a) < 18) return;
      const w = Math.atan2(p.y - a.y, p.x - a.x); let d = w - last; last = w;
      while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      a.ang += d;
      const gain = a.dir === 0 ? Math.abs(d) : d * a.dir;
      a.got = clamp(a.got + gain, 0, a.need);
      tick += Math.abs(d); if (tick > 0.5) { tick = 0; ctx.sfx.click(); if (gain > 0) ctx.sfx.note(Math.floor((a.got / a.need) * 9)); }
      if (a.got >= a.need - 0.01) { a.ok = true; ctx.sfx.good(); ctx.fx.sparks(a.x, a.y, 18); }
    },
    up() { held = null; },
    hint() {
      const a = list.find((q) => !q.ok); if (!a) return null;
      const dir = a.dir || 1, steps = Math.min(14, Math.ceil((a.need - a.got) / 0.6) + 2);
      return { kind: 'drag', path: Array.from({ length: steps + 1 }, (_, i) => ({ x: a.x + Math.cos(a.ang + dir * i * 0.6) * a.r, y: a.y + Math.sin(a.ang + dir * i * 0.6) * a.r })) } as Gesture;
    },
    draw(g, t, k) { render(g, t, k); },
  };
}
const ringFill = (g: G, x: number, y: number, r: number, v: number) => {
  g.beginPath(); g.arc(x, y, r, 0, 7); g.lineWidth = 16; g.strokeStyle = 'rgba(29,58,69,.2)'; g.stroke();
  if (v > 0) { g.beginPath(); g.arc(x, y, r, -1.57, -1.57 + 6.283 * v); g.strokeStyle = C.green; g.lineCap = 'round'; g.stroke(); }
};

export const crank: Make = (ctx, n, tier) => {
  const count = tier === 3 ? 2 : 1;
  const list: Dial[] = Array.from({ length: count }, (_, i) => ({
    x: count === 1 ? 420 : i ? 930 : 270, y: 450, r: count === 1 ? 165 : 130,
    need: tier === 1 ? (n ? 9 : 5) : tier === 2 ? 14 : 16,
    dir: tier === 1 ? 0 : tier === 2 ? (n % 2 ? -1 : 1) : i ? -1 : 1, got: 0, ang: 0, ok: false,
  }));
  const valve = tier >= 2 && n % 2 === 1;
  return dials(ctx, list, (g, t) => {
    const v = list.reduce((s, a) => s + a.got / a.need, 0) / count;
    if (count === 1) { // Eimeraufzug
      box(g, 760, 150, 40, 620, 12, C.woodD); box(g, 1080, 150, 40, 620, 12, C.woodD); box(g, 740, 150, 400, 44, 12, C.wood);
      const by = 640 - v * 330;
      gear(g, 940, 195, 45, 10, list[0].ang, C.yellow);
      line(g, [420, 450, 420, 172, 940, 150, 940, by - 60], C.ink, 7);
      g.beginPath(); g.arc(940, by, 75, Math.PI, 0); ink(g, null, 7);
      poly(g, [850, by, 1030, by, 1005, by + 120, 875, by + 120], C.blue, 6);
      robot(g, 940, by + 62, 150, t, v >= 1 ? 1 : 0);
      poly(g, [855, by + 30, 1025, by + 30, 1005, by + 120, 875, by + 120], C.blue, 6); star(g, 940, by + 74, 22);
    } else { // Brücke zwischen zwei Kurbeln
      box(g, 430, 650, 340, 120, 20, C.water);
      for (const [i, sx] of [[0, 430], [1, 770]] as const) { const q = list[i].got / list[i].need; at(g, sx, 660, () => { box(g, i ? -175 : 0, -16, 175, 32, 10, C.wood); }, (i ? 1 : -1) * (1 - q) * 1.45); }
      if (v >= 1) robot(g, 600 + Math.sin(t) * 80, 645, 130, t, 1);
    }
    for (const a of list) {
      ringFill(g, a.x, a.y, a.r + 46, a.got / a.need);
      circle(g, a.x, a.y, a.r + 24, C.metalD, 6);
      at(g, a.x, a.y, () => {
        if (valve) { circle(g, 0, 0, a.r, null, 44, C.ink); circle(g, 0, 0, a.r, null, 30, C.red); for (let i = 0; i < 4; i++) { const w = (i * Math.PI) / 2; line(g, [0, 0, Math.cos(w) * a.r, Math.sin(w) * a.r], C.ink, 30); line(g, [0, 0, Math.cos(w) * a.r, Math.sin(w) * a.r], C.red, 18); } circle(g, 0, 0, 44, C.yellow); }
        else { gear(g, 0, 0, a.r, 14, 0, C.orange, 6); line(g, [0, 0, a.r, 0], C.ink, 42); line(g, [0, 0, a.r, 0], C.metal, 28); circle(g, 0, 0, 36, C.metal); }
      }, a.ang);
      const hx = a.x + Math.cos(a.ang) * a.r, hy = a.y + Math.sin(a.ang) * a.r;
      circle(g, hx, hy, 48, a.ok ? C.green : C.yellow, 6); smiley(g, hx, hy, 55, a.ok);
      if (a.dir && !a.ok) arrowArc(g, a.x, a.y, a.r + 80, a.dir, t);
    }
  });
};

export const screws: Make = (ctx, n, tier) => {
  const count = tier === 1 ? 1 + Math.min(1, Math.floor(n / 2)) : tier === 2 ? 3 : 4;
  const list: Dial[] = Array.from({ length: count }, (_, i) => ({
    x: 600 + (i - (count - 1) / 2) * (count > 3 ? 270 : 340), y: count > 2 ? (i % 2 ? 540 : 340) : 430, r: count > 2 ? 95 : 130,
    need: tier === 1 ? 7 : 11, dir: tier === 3 ? (i % 2 ? -1 : 1) : tier === 2 ? 1 : 0, got: 0, ang: -1.57, ok: false,
  }));
  return dials(ctx, list, (g, t) => {
    plank(g, 60, 150, 1080, 590);
    box(g, 90, 175, 1020, 540, 30, C.sky);
    for (const x of [125, 1075]) for (const y of [210, 680]) screw(g, x, y, 14, x + y);
    for (const a of list) {
      const v = a.got / a.need, rr0 = a.r * (0.78 - v * 0.12);
      ringFill(g, a.x, a.y, a.r + 14, v);
      circle(g, a.x, a.y + 14 * (1 - v), rr0, C.metalD, 6);
      circle(g, a.x, a.y, rr0, a.ok ? C.yellow : C.metal, 6);
      at(g, a.x, a.y, () => { box(g, -rr0 * 0.72, -13, rr0 * 1.44, 26, 9, C.ink, 0); if (tier !== 1) box(g, -13, -rr0 * 0.72, 26, rr0 * 1.44, 9, C.ink, 0); }, a.ang);
      // Schraubendreher-Griff
      const hx = a.x + Math.cos(a.ang) * a.r, hy = a.y + Math.sin(a.ang) * a.r;
      if (!a.ok) { line(g, [a.x + Math.cos(a.ang) * rr0, a.y + Math.sin(a.ang) * rr0, hx, hy], C.ink, 14); circle(g, hx, hy, 34, C.red, 5); circle(g, hx - 8, hy - 9, 8, 'rgba(255,255,255,.6)', 0); if (a.dir) arrowArc(g, a.x, a.y, a.r + 44, a.dir, t); }
      else star(g, a.x, a.y - a.r - 20, 24);
    }
  });
};

/** Säge hin und her. */
export const saw: Make = (ctx, n, tier) => {
  const count = tier === 1 ? 1 : tier === 2 ? 2 : 3;
  const need = tier === 1 ? 1400 + n * 300 : 1800;
  const items = Array.from({ length: count }, (_, i) => ({ y: count === 1 ? 430 : count === 2 ? 290 + i * 270 : 240 + i * 205, got: 0, x: 600, fall: 0 }));
  let held = -1, acc = 0, dirn = 0;
  return {
    update(dt) { for (const a of items) if (a.got >= need) a.fall += dt; },
    done: () => items.every((a) => a.got >= need),
    down(p) {
      held = items.findIndex((a) => a.got < need && Math.abs(p.y - a.y) < 105);
      if (held < 0) return false;
      items[held].x = clamp(p.x, 330, 870); ctx.sfx.pick(); return true;
    },
    move(p) {
      const a = items[held]; if (!a || a.got >= need) return;
      const x = clamp(p.x, 330, 870), dx = x - a.x; a.x = x; a.got += Math.abs(dx); acc += Math.abs(dx);
      if (Math.sign(dx) && Math.sign(dx) !== dirn) { dirn = Math.sign(dx); ctx.sfx.whoosh(); }
      if (acc > 90) { acc = 0; ctx.sfx.bump(0.3); ctx.fx.drops(720, a.y - 30 + (a.got / need) * 60, 4, C.wood); }
      if (a.got >= need) { ctx.sfx.good(); ctx.sfx.boing(); ctx.fx.puff(720, a.y, 12); }
    },
    up() { held = -1; },
    hint() {
      const a = items.find((q) => q.got < need); if (!a) return null;
      const L = 380, R = 820, path: Pt[] = [{ x: a.x, y: a.y }]; let x = a.x, left = need - a.got + 100;
      for (let i = 0; left > 0 && i < 6; i++) { const to = Math.abs(x - L) > Math.abs(x - R) ? L : R; left -= Math.abs(to - x); x = to; path.push({ x, y: a.y }); }
      return { kind: 'drag', path };
    },
    draw(g, t) {
      for (const a of items) {
        const v = Math.min(1, a.got / need);
        box(g, 80, a.y + 55, 130, 40, 10, C.metalD); box(g, 990, a.y + 55, 130, 40, 10, C.metalD);
        box(g, 60, a.y - 34, 660, 92, 14, C.wood);
        at(g, 720, a.y + 58, () => { box(g, 0, -92, 420, 92, 14, C.wood); star(g, 290, -46, 20); }, a.got >= need ? Math.min(1.1, a.fall * a.fall * 6) : 0);
        for (let i = 0; i < 4; i++) line(g, [110 + i * 150, a.y + (i % 2) * 24 - 8, 180 + i * 150, a.y + (i % 2) * 24 - 8], C.woodD, 5);
        g.setLineDash([14, 12]); line(g, [720, a.y - 34, 720, a.y + 58], C.ink, 5); g.setLineDash([]);
        line(g, [720, a.y - 34, 720, a.y - 34 + v * 92], C.ink, 12);
        if (a.got < need) {
          const sy = a.y - 40 + v * 70;
          at(g, a.x + 120, sy, () => {
            const teeth: number[] = [-230, -34, 80, -34, 80, 20]; for (let x = 80; x > -230; x -= 31) teeth.push(x - 15, 4, x - 31, 20);
            poly(g, teeth, C.metal, 5); box(g, 70, -48, 100, 82, 26, C.red); box(g, 100, -24, 40, 34, 14, C.cream, 4);
          });
          poly(g, [330, a.y - 92, 370, a.y - 120, 370, a.y - 103, 430, a.y - 103, 430, a.y - 120, 470, a.y - 92, 430, a.y - 64, 430, a.y - 81, 370, a.y - 81, 370, a.y - 64], 'rgba(255,255,255,.8)', 4);
        }
        for (let i = 0; i < 5; i++) circle(g, 90 + i * 34, a.y - 62, 11, v >= (i + 1) / 5 ? C.green : C.cream, 3);
      }
      void t;
    },
  };
};
