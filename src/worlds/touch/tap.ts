import type { G, Pt } from '../../core/types';
import { C, at, box, bulb, circle, gear, glow, line, poly, robot, star } from '../../core/art';
import { dist, pop } from '../../core/util';
import { Act, Make, plank, smiley, tapG } from './common';

const still = { move() {}, up() {} };

/** Ein riesiger Knopf – die allererste Berührung. */
export const button: Make = (ctx) => {
  let on = false, press = 0, k0 = 0;
  const B = { x: 420, y: 500 };
  return {
    ...still,
    update(dt) { press = Math.max(0, press - dt * 3); if (on) k0 += dt; },
    done: () => on,
    down(p) { if (on || dist(p, B) > 230) return false; on = true; press = 1; ctx.sfx.boing(); ctx.sfx.bell(); ctx.fx.sparks(B.x, B.y - 90, 18); return true; },
    hint: () => (on ? null : tapG(B.x, B.y - 20)),
    draw(g, t) {
      plank(g, 180, 560, 840, 190);
      box(g, B.x - 210, 520, 420, 110, 30, C.metal);
      const s = 1 + (on ? 0 : Math.sin(t * 3) * 0.03);
      at(g, B.x, 520, () => {
        g.beginPath(); g.ellipse(0, -10 + press * 40, 170, 140 - press * 40, 0, Math.PI, 0); g.closePath(); g.fillStyle = on ? C.green : C.red; g.fill(); g.lineWidth = 6; g.strokeStyle = C.ink; g.stroke();
        g.beginPath(); g.ellipse(-60, -90 + press * 40, 50, 22, -0.5, 0, 7); g.fillStyle = 'rgba(255,255,255,.45)'; g.fill();
        smiley(g, 0, -60 + press * 40, 100, on);
      }, 0, s);
      // Kiste mit Überraschung
      const up = on ? pop(k0 / 0.6) : 0, bx = 860;
      if (on) {
        for (let y = 0; y < 5; y++) line(g, [bx - 30, 520 - (y * up * 40), bx + 30, 500 - y * up * 40], C.metalD, 9);
        robot(g, bx, 520 - up * 190, 210, t, 1);
        for (let i = 0; i < 6; i++) star(g, bx + Math.cos(t * 2 + i) * 190, 300 + Math.sin(t * 2 + i) * 110, 20, [C.yellow, C.pink, C.mint][i % 3], 4, t);
      }
      box(g, bx - 100, 490, 200, 140, 18, C.blue); star(g, bx, 560, 34, C.yellow);
      at(g, bx - 100, 490, () => box(g, 0, -28, 210, 30, 12, C.yellow), on ? -1.9 * Math.min(1, k0 * 5) : 0);
      gear(g, 200, 600, 55, 9, on ? t * 3 : 0, C.yellow); gear(g, 1040, 640, 45, 8, on ? -t * 3 : 0, C.orange);
    },
  };
};

/** Große Muttern in Seifenblasen antippen. */
export const nuts: Make = (ctx, n, tier, r) => {
  const count = [2, 3, 5, 6, 7, 9][Math.min(5, n)];
  const cells = r.shuffle(Array.from({ length: 12 }, (_, i) => i)).slice(0, count);
  const items = cells.map((c, i) => ({ x: 190 + (c % 4) * 260 + r.int(-30, 30), y: 240 + Math.floor(c / 4) * 205 + r.int(-20, 20), hp: tier === 1 ? 1 : tier === 2 ? 1 + (i % 2) : 2 + (i % 3 === 0 ? 1 : 0), ph: r.next() * 6, pop: 0, c: r.pick([C.yellow, C.orange, C.green, C.blue, C.pink]) }));
  let t = 0, got = 0;
  const pos = (it: (typeof items)[0]): Pt => ({ x: it.x + Math.sin(t * 0.9 + it.ph) * 8, y: it.y + Math.sin(t * 1.4 + it.ph) * 10 });
  return {
    ...still,
    update(dt) { t += dt; for (const i of items) if (i.hp === 0) i.pop += dt; },
    done: () => items.every((i) => i.hp === 0),
    down(p) {
      const it = items.filter((i) => i.hp > 0).map((i) => ({ i, d: dist(p, pos(i)) })).filter((e) => e.d < 115).sort((a, b) => a.d - b.d)[0]?.i;
      if (!it) return false;
      const q = pos(it); it.hp--;
      if (it.hp === 0) { ctx.sfx.popS(); ctx.sfx.note(got++); ctx.fx.sparks(q.x, q.y, 14, C.white); } else { ctx.sfx.splash(); ctx.fx.drops(q.x, q.y, 10, C.waterL); }
      return true;
    },
    hint() { const it = items.find((i) => i.hp > 0); return it ? tapG(pos(it).x, pos(it).y) : null; },
    draw(g) {
      for (const i of items) {
        const q = pos(i);
        if (i.hp === 0) { if (i.pop < 0.8) { g.globalAlpha = 1 - i.pop / 0.8; gear(g, q.x, q.y + i.pop * i.pop * 700, 50, 6, i.pop * 8, i.c); g.globalAlpha = 1; } continue; }
        const hex: number[] = []; for (let k = 0; k < 6; k++) hex.push(q.x + Math.cos((k * Math.PI) / 3 + i.ph) * 66, q.y + Math.sin((k * Math.PI) / 3 + i.ph) * 66);
        poly(g, hex, i.c, 6); circle(g, q.x, q.y, 43, C.cream, 5); smiley(g, q.x, q.y, 68);
        for (let b = 1; b < i.hp; b++) { circle(g, q.x, q.y, 72 + b * 14, 'rgba(166,224,250,.35)', 5, C.blueD); }
        circle(g, q.x, q.y, 72 + (i.hp - 1) * 14, 'rgba(255,255,255,.12)', 3, 'rgba(255,255,255,.9)');
        g.beginPath(); g.arc(q.x, q.y, 59 + (i.hp - 1) * 14, 3.6, 4.5); g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke();
      }
    },
  };
};

/** Lampen anknipsen. Stufe 2: Nachbar geht mit um. Stufe 3: beide Nachbarn. */
export const lamps: Make = (ctx, n, tier, r) => {
  const count = tier === 1 ? [2, 3, 4, 5][Math.min(3, n)] : tier === 2 ? 4 + Math.min(1, n) : 5 + Math.min(1, n);
  const mask = (i: number) => (1 << i) | (tier >= 2 && i + 1 < count ? 1 << (i + 1) : 0) | (tier >= 3 && i > 0 ? 1 << (i - 1) : 0);
  const full = (1 << count) - 1;
  let state = 0;
  const solve = (s: number): number[] | null => {
    let best: number[] | null = null;
    for (let set = 0; set <= full; set++) {
      let v = s; const ids: number[] = [];
      for (let i = 0; i < count; i++) if (set & (1 << i)) { v ^= mask(i); ids.push(i); }
      if (v === full && (!best || ids.length < best.length)) best = ids;
    }
    return best;
  };
  if (tier === 1) state = 0;
  else for (let tries = 0; tries < 60; tries++) {
    state = full; for (const i of r.shuffle([...Array(count).keys()]).slice(0, tier === 2 ? 2 + (n % 2) : 3 + (n % 2))) state ^= mask(i);
    const sol = solve(state); if (state !== full && sol && sol.length >= 2) break;
  }
  const gap = Math.min(220, 1040 / count), X = (i: number) => 600 + (i - (count - 1) / 2) * gap, Y = 360;
  return {
    ...still,
    update() {},
    done: () => state === full,
    down(p) {
      if (state === full) return false;
      for (let i = 0; i < count; i++) if (Math.abs(p.x - X(i)) < gap / 2 && p.y > 220 && p.y < 660) {
        if (tier === 1 && state & (1 << i)) { ctx.sfx.bell(); return true; }
        state ^= mask(i); ctx.sfx.click(); if (state & (1 << i)) { ctx.sfx.note(i); ctx.fx.sparks(X(i), Y, 10); } return true;
      }
      return false;
    },
    up() {},
    hint() { const s = solve(state); return s && s.length ? tapG(X(s[0]), 560) : null; },
    draw(g, t, k) {
      plank(g, 60, 480, 1080, 190);
      line(g, [X(0), 620, X(count - 1), 620], C.ink, 12);
      for (let i = 0; i < count; i++) {
        const on = !!(state & (1 << i)), s = Math.min(80, gap * 0.4);
        line(g, [X(i), Y + s, X(i), 620], C.ink, 12); line(g, [X(i), Y + s, X(i), 620], on ? C.yellow : C.metal, 4);
        at(g, X(i), Y, () => bulb(g, 0, 0, s, on), k ? Math.sin(t * 8 + i) * 0.1 : 0);
        smiley(g, X(i), Y - s * 0.2, s * 0.8, on);
        box(g, X(i) - 55, 515, 110, 96, 20, on ? C.green : C.red);
        circle(g, X(i), on ? 540 : 585, 26, C.cream, 5);
        if (tier >= 2) { // zeigt, welche Lampen der Schalter umschaltet
          const m = mask(i); let c = 0; for (let j = 0; j < count; j++) if (m & (1 << j)) c++;
          let x = X(i) - (c - 1) * 16; for (let j = 0; j < count; j++) if (m & (1 << j)) { circle(g, x, 645, j === i ? 13 : 9, C.yellow, 3); x += 32; }
        }
      }
      if (k) glow(g, 600, Y, 500, '255,236,130', 0.35);
    },
  };
};

/** Nägel einschlagen. */
export const hammer: Make = (ctx, n, tier, r) => {
  const count = tier === 1 ? 1 + Math.min(1, Math.floor(n / 2)) : tier + n % 2 + (tier === 3 ? 0 : 1);
  const nails = Array.from({ length: count }, (_, i) => { const hits = tier === 1 ? 3 : r.int(3, 3 + tier - 1); return { x: 600 + (i - (count - 1) / 2) * 200, left: hits, hits, wob: 0 }; });
  let swing = 0, sx = 600, sy = 300;
  const head = (i: number) => 560 - 40 - (nails[i].left / nails[i].hits) * 190;
  return {
    ...still,
    update(dt) { swing = Math.max(0, swing - dt * 4); for (const a of nails) a.wob = Math.max(0, a.wob - dt * 3); },
    done: () => nails.every((a) => a.left === 0),
    down(p) {
      const i = nails.findIndex((a) => Math.abs(p.x - a.x) < 95 && p.y > 180 && p.y < 700);
      if (i < 0) return false;
      const a = nails[i]; swing = 1; sx = a.x; sy = head(i);
      if (a.left === 0) { ctx.sfx.bump(); return true; }
      a.left--; a.wob = 1; ctx.sfx.bump(1); ctx.sfx.click(); ctx.fx.sparks(a.x, head(i), 8, C.white);
      if (a.left === 0) { ctx.sfx.good(); ctx.fx.puff(a.x, 560, 10); }
      return true;
    },
    hint() { const i = nails.findIndex((a) => a.left > 0); return i < 0 ? null : tapG(nails[i].x, head(i)); },
    draw(g, t) {
      plank(g, 100, 560, 1000, 180);
      nails.forEach((a, i) => {
        const y = head(i), w = Math.sin(a.wob * 30) * a.wob * 8;
        line(g, [a.x + w, y, a.x, 568], C.ink, 30); line(g, [a.x + w, y, a.x, 564], C.metal, 18);
        box(g, a.x - 66 + w, y - 34, 132, 52, 22, a.left ? C.metal : C.yellow);
        if (a.left) smiley(g, a.x + w, y - 6, 54); else star(g, a.x, 640, 30, C.yellow);
        for (let h = 0; h < a.hits; h++) circle(g, a.x + (h - (a.hits - 1) / 2) * 26, 700, 9, h < a.hits - a.left ? C.green : C.cream, 3);
      });
      const i = nails.findIndex((a) => a.left > 0);
      const hx = swing > 0 ? sx : i >= 0 ? nails[i].x : 1060, hy = swing > 0 ? sy - 40 : i >= 0 ? head(i) - 90 + Math.sin(t * 3) * 8 : 300;
      at(g, hx + 120, hy + 40, () => { box(g, -130, -12, 170, 26, 12, C.woodD); box(g, -170, -48, 62, 96, 14, C.dark); box(g, -166, 36, 54, 16, 6, C.metal); }, swing > 0 ? -0.05 : 0.5);
    },
  };
};

/** Gemeinsam: gedrückt halten zum Pumpen/Füllen. */
export const pump: Make = (ctx, n, tier) => fill(ctx, n, tier, false);
export const tank: Make = (ctx, n, tier) => fill(ctx, n, tier, true);
function fill(ctx: Parameters<Make>[0], n: number, tier: number, water: boolean): Act {
  const count = tier === 1 ? 1 : tier === 2 ? 2 + (n > 0 ? 1 : 0) : 3;
  const marked = tier === 3; // bis zur Markierung füllen
  const marks = [0.7, 0.45, 0.85];
  const items = Array.from({ length: count }, (_, i) => ({ x: 600 + (i - (count - 1) / 2) * 340, v: 0, ok: false, drain: false, goal: marked ? marks[(i + n) % 3] : 1 }));
  let held = -1, t = 0;
  const BY = 690;
  return {
    move() {},
    update(dt) {
      t += dt;
      items.forEach((a, i) => {
        if (held === i && !a.ok && !a.drain) {
          a.v = Math.min(1.05, a.v + dt * 0.4);
          if (water) { ctx.sfx.water(1, 0.85 + a.v * 0.45); ctx.fx.drops(a.x + (Math.sin(t * 30) * 20), 530 - a.v * 250, 1); } else ctx.sfx.motor(1, 0.8 + a.v * 0.7);
          if (!marked && a.v >= 1) { a.ok = true; ctx.sfx.good(); ctx.fx.sparks(a.x, 360, 16); }
          if (marked && a.v >= 1.05) { a.drain = true; ctx.sfx.glug(); }
        }
        if (a.drain) { a.v -= dt * 0.8; ctx.fx.puff(a.x + 100, 350, 1); if (a.v <= 0) { a.v = 0; a.drain = false; } }
      });
    },
    done: () => items.every((a) => a.ok),
    down(p) {
      const i = items.findIndex((a) => Math.abs(p.x - a.x) < 165 && p.y > 180 && p.y < 780);
      if (i < 0) return false;
      if (items[i].ok) { ctx.sfx.boing(); return true; }
      held = i; ctx.sfx.pick(); return true;
    },
    up() {
      const a = items[held]; held = -1; if (!a || a.ok || !marked || a.drain) return;
      if (Math.abs(a.v - a.goal) <= 0.09) { a.ok = true; a.v = a.goal; ctx.sfx.good(); ctx.fx.sparks(a.x, 360, 16); }
      else if (a.v > a.goal) { a.drain = true; ctx.sfx.nope(); }
    },
    hint() {
      if (items.some((a) => a.drain)) return null;
      const a = items.find((q) => !q.ok); if (!a) return null;
      return { kind: 'hold', at: { x: a.x, y: BY }, secs: Math.max(0.05, (a.goal - a.v) / 0.4 + (marked ? 0 : 0.2)) };
    },
    draw(g, _t, k) {
      plank(g, 60, 620, 1080, 150);
      items.forEach((a, i) => {
        const h = held === i && !a.ok, x = a.x, w = count > 2 ? 190 : 260;
        if (water) {
          box(g, x - 18, 160, 36, 90, 8, C.metalD); box(g, x - 45, 235, 90, 30, 10, C.metal);
          box(g, x - w / 2, 270, w, 280, 30, C.white);
          const lv = Math.min(1, a.v) * 250;
          if (lv > 4) { g.fillStyle = C.water; g.fillRect(x - w / 2 + 8, 540 - lv, w - 16, lv); g.fillStyle = C.waterL; for (let s = 0; s < 6; s++) circle(g, x - w / 2 + 22 + s * (w - 44) / 5, 540 - lv + Math.sin(t * 4 + s) * 3, 12, C.waterL, 0); }
          if (h) line(g, [x, 265, x, 540 - lv], C.water, 18);
          const fy = 540 - Math.max(20, lv);
          at(g, x, fy - 14, () => { circle(g, 0, -10, 26, C.yellow); circle(g, 18, -36, 18, C.yellow); poly(g, [30, -38, 48, -33, 30, -28], C.orange, 3); circle(g, 22, -40, 4, C.ink, 0); }, Math.sin(t * 2 + i) * 0.1, 1.6);
          rrOutline(g, x - w / 2, 270, w, 280);
        } else {
          const s = 64 + Math.min(1, a.v) * (count > 2 ? 76 : 110), by = 440 - (a.ok ? Math.sin(t * 2 + i) * 8 : 0);
          line(g, [x, 620, x + 20, 560, x, by + s], C.ink, 12);
          g.beginPath(); g.ellipse(x, by - s * 0.1, s * 0.9, s * 1.08, 0, 0, 7); g.fillStyle = [C.red, C.blue, C.purple][i % 3]; g.fill(); g.lineWidth = 6; g.strokeStyle = C.ink; g.stroke();
          poly(g, [x, by + s - 4, x - 16, by + s + 16, x + 16, by + s + 16], [C.red, C.blue, C.purple][i % 3]);
          g.beginPath(); g.ellipse(x - s * 0.4, by - s * 0.55, s * 0.14, s * 0.26, 0.6, 0, 7); g.fillStyle = 'rgba(255,255,255,.6)'; g.fill();
          if (s > 55) smiley(g, x, by - s * 0.1, s, a.ok);
        }
        if (marked) {
          const my = water ? 540 - a.goal * 250 : 0;
          if (water) { line(g, [x - w / 2 - 14, my, x + w / 2 + 14, my], C.redD, 8); poly(g, [x - w / 2 - 44, my - 20, x - w / 2 - 14, my, x - w / 2 - 44, my + 20], C.red, 4); }
          else { const s = 64 + a.goal * 76; g.setLineDash([18, 14]); g.beginPath(); g.ellipse(x, 440 - s * 0.1, s * 0.9, s * 1.08, 0, 0, 7); g.lineWidth = 7; g.strokeStyle = C.ink; g.stroke(); g.setLineDash([]); }
        }
        // Pumpknopf
        box(g, x - 85, 650, 170, 100, 26, C.metalD);
        circle(g, x, h ? 692 : 678, 56, a.ok ? C.green : C.red, 6);
        if (a.ok) star(g, x, 678, 28, C.yellow, 4); else { poly(g, [x - 20, (h ? 706 : 692) - 6, x, (h ? 670 : 656), x + 20, (h ? 706 : 692) - 6], C.white, 4); }
        if (!a.ok && !h && !k) { g.globalAlpha = 0.5 + Math.sin(t * 5) * 0.3; circle(g, x, 678, 68, null, 5, C.white); g.globalAlpha = 1; }
      });
    },
  };
}
function rrOutline(g: G, x: number, y: number, w: number, h: number) { box(g, x, y, w, h, 30, 'rgba(255,255,255,.12)', 7); line(g, [x + 22, y + 30, x + 22, y + h - 60], 'rgba(255,255,255,.7)', 10); line(g, [x, y + h + 2, x + w, y + h + 2], C.ink, 6); }
