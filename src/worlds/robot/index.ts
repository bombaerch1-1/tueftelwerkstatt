import type { G, Gesture, LevelInfo, Pt, Puzzle, PuzzleCtx, World } from '../../core/types';
import { makeLevels } from '../../core/types';
import { C, at, bench, box, circle, robot, rr, ink, star } from '../../core/art';
import { Btn, icon } from '../../core/ui';
import { clamp, ease } from '../../core/util';
import { Dir, Expanded, Op, State, Token, DIRS, VEC, expand, loopEnd, simulate, solve, solved, startState, step } from './logic';
import { Feature, Level, build, opsFor } from './levels';
import { arrow, belt, card, claw, crate, door, gate, goalItem, keyPic, loopSign, parcel, pit, plate, target, wall } from './draw';

const STEP = 0.42;
const tap = (x: number, y: number): Gesture => ({ kind: 'tap', at: { x, y } });
const slot = (i: number) => ({ x: 105 + (i % 11) * 99, y: 645 + Math.floor(i / 11) * 92 });

function create(info: LevelInfo, ctx: PuzzleCtx): Puzzle {
  const lv: Level = build(info), b = lv.board, ops = opsFor(lv);
  const cell = Math.min(info.tier === 1 ? 150 : 110, Math.floor(750 / b.w), Math.floor((lv.direct ? 580 : 450) / b.h));
  const ox = 420 - (cell * b.w) / 2, oy = (lv.direct ? 440 : 353) - (cell * b.h) / 2;
  const C_ = (p: number): Pt => ({ x: ox + ((p % b.w) + 0.5) * cell, y: oy + (Math.floor(p / b.w) + 0.5) * cell });

  let prog: Token[] = [], s: State = startState(b), t = 0, jumpMode = false, won = 0, sent = false;
  let queue: Expanded[] | null = null, qi = 0, wait = 0, fail = 0, active = -1;
  let anim: { pts: Pt[]; t: number; dur: number; jump: boolean } | null = null, bumpDir: Dir | null = null, bumpT = 9, face = 1;

  const running = () => queue !== null || fail > 0;
  function doStep(op: Op): boolean {
    const r = step(b, s, op);
    const d = (op === 'G' ? null : op.length === 2 ? op[1] : op) as Dir | null;
    if (d === 'L') face = -1; if (d === 'R') face = 1;
    if (!r) { bumpDir = d; bumpT = 0; ctx.sfx.boing(); const p = C_(s.p); if (d) ctx.fx.sparks(p.x + VEC[d][0] * cell * 0.5, p.y + VEC[d][1] * cell * 0.5, 10); return false; }
    const before = s; s = r.s;
    anim = { pts: [C_(before.p), ...r.path.map(C_)], t: 0, dur: STEP * 0.8 * r.path.length, jump: op.length === 2 };
    if (op === 'G') { ctx.sfx.snap(); }
    else if (op.length === 2) ctx.sfx.boing(); else ctx.sfx.motor();
    if (r.belt) ctx.sfx.whoosh();
    const p = C_(s.p);
    if (s.got !== before.got) { ctx.sfx.good(); ctx.fx.sparks(p.x, p.y, 16); }
    if (s.keys !== before.keys || s.open !== before.open) { ctx.sfx.bell(); ctx.fx.sparks(p.x, p.y, 12, C.white); }
    if (s.crates !== before.crates) ctx.sfx.bump(1);
    if (solved(b, s)) { queue = null; won = 0.001; ctx.sfx.power(); }
    return true;
  }
  function reset() { s = startState(b); anim = null; active = -1; const p = C_(s.p); ctx.fx.puff(p.x, p.y, 10); }
  function play() {
    if (!prog.length) { ctx.sfx.nope(); return; }
    reset(); queue = expand(prog); qi = 0; wait = 0.3; jumpMode = false; ctx.sfx.power();
  }
  const count = () => prog.filter((x) => x !== 'E').length;
  const openLoop = () => { for (let i = prog.length - 1; i >= 0; i--) { if (prog[i] === 'E') return false; if (prog[i] === 'L2' || prog[i] === 'L3') return true; } return false; };
  function push(tok: Token) {
    if (tok !== 'E' && count() >= lv.slots) { ctx.sfx.nope(); return; }
    if (prog.length >= 22) { ctx.sfx.nope(); return; }
    prog.push(tok); ctx.sfx.snap();
  }
  function removeCard(i: number) {
    const tk = prog[i];
    if (tk === 'L2' || tk === 'L3') { const e = loopEnd(prog, i); if (prog[e] === 'E') prog.splice(e, 1); }
    prog.splice(i, 1); ctx.sfx.pick(); const q = slot(i); ctx.fx.puff(q.x, q.y);
  }
  function dirTap(d: Dir) {
    if (lv.direct) { if (!anim || anim.t >= anim.dur * 0.5) doStep(d); return; }
    push(jumpMode ? (`J${d}` as Op) : d); jumpMode = false;
  }

  // Knöpfe
  const PAD: Record<Dir, Pt> = lv.direct ? { U: { x: 985, y: 300 }, L: { x: 875, y: 420 }, D: { x: 985, y: 420 }, R: { x: 1095, y: 420 } } : { U: { x: 985, y: 215 }, L: { x: 875, y: 325 }, D: { x: 985, y: 325 }, R: { x: 1095, y: 325 } };
  const btns: Btn[] = [];
  const add = (x: number, y: number, r: number, col: string, draw: (g: G) => void, fn: () => void) => { const q = new Btn(x, y, r, draw, col, () => { if (!running() && !won) fn(); }); btns.push(q); return q; };
  for (const d of DIRS) add(PAD[d].x, PAD[d].y, 52, C.blue, (g) => arrow(g, 0, jumpMode ? 6 : 0, jumpMode ? 56 : 64, d, C.white, jumpMode), () => dirTap(d));
  const AT = { L2: { x: 875, y: 440 }, L3: { x: 985, y: 440 }, trash: { x: 1095, y: 440 }, grab: { x: 875, y: 545 }, play: { x: 1092, y: 738 }, jump: { x: 1095, y: 545 } };
  let playB: Btn | null = null;
  if (!lv.direct) {
    playB = add(AT.play.x, AT.play.y, 50, C.green, (g) => icon(g, 'play', 4, 0, 72), play);
    add(AT.trash.x, AT.trash.y, 46, C.metal, (g) => icon(g, 'trash', 0, 0, 54), () => { prog = []; jumpMode = false; ctx.sfx.whoosh(); });
    if (lv.loops) for (const n of [2, 3] as const) { const q = n === 2 ? AT.L2 : AT.L3; add(q.x, q.y, 48, C.orange, (g) => (openLoop() ? card(g, 'E', 0, 0, false, false) : loopSign(g, 0, 0, 74, n)), () => push(openLoop() ? 'E' : (`L${n}` as Token))); }
    if (lv.jump) add(AT.jump.x, AT.jump.y, 48, C.purple, (g) => { arrow(g, 0, 6, 52, 'U', jumpMode ? C.yellow : C.white, true); }, () => { jumpMode = !jumpMode; ctx.sfx.boing(); });
    if (lv.grab) add(AT.grab.x, AT.grab.y, 48, C.pink, (g) => claw(g, 0, 2, 62), () => push('G'));
  }
  let pressed: Btn | null = null, cardDown = -1;
  const cardAt = (p: Pt) => (lv.direct ? -1 : prog.findIndex((_, i) => { const q = slot(i); return Math.abs(p.x - q.x) <= 49 && Math.abs(p.y - q.y) <= 46; }));

  function hint(): Gesture | null {
    if (won || running()) return null;
    if (lv.direct) { const w = solve(b, s, ops); return w?.length ? tap(PAD[w[0] as Dir].x, PAD[w[0] as Dir].y) : null; }
    const sim = simulate(b, prog);
    if (sim?.won) return tap(AT.play.x, AT.play.y);
    let next: Token | undefined, i = 0;
    while (i < prog.length && prog[i] === lv.solution[i]) i++;
    if (i === prog.length) next = lv.solution[i];
    if (next === undefined && !lv.loops && sim) {
      const way = solve(b, sim.s, ops);
      if (way?.length && prog.length + way.length <= lv.slots) next = way[0];
    }
    if (next === undefined) {
      if (i < prog.length) { const q = slot(i); return tap(q.x, q.y); }
      return tap(AT.play.x, AT.play.y);
    }
    if (next === 'L2' || next === 'L3') return tap(AT[next].x, AT[next].y);
    if (next === 'E') { const q = lv.solution[lv.solution.lastIndexOf('L3', i)] === 'L3' ? AT.L3 : AT.L2; return tap(q.x, q.y); }
    if (next === 'G') return tap(AT.grab.x, AT.grab.y);
    if ((next.length === 2) !== jumpMode) return tap(AT.jump.x, AT.jump.y);
    const d = (next.length === 2 ? next[1] : next) as Dir;
    return tap(PAD[d].x, PAD[d].y);
  }

  function drawBoard(g: G) {
    box(g, ox - 10, oy - 4, cell * b.w + 20, cell * b.h + 20, 22, C.woodD);
    box(g, ox - 10, oy - 10, cell * b.w + 20, cell * b.h + 20, 22, C.wood);
    for (let q = 0; q < b.w * b.h; q++) {
      const p = C_(q), h = cell / 2;
      box(g, p.x - h + 2, p.y - h + 2, cell - 4, cell - 4, 8, ((q % b.w) + Math.floor(q / b.w)) % 2 ? C.cream : C.paper, 2);
      if (b.belts.has(q)) belt(g, p.x, p.y, cell, b.belts.get(q)!, t);
      if (b.pits.has(q)) pit(g, p.x, p.y, cell);
    }
    const sp = C_(b.start); circle(g, sp.x, sp.y, cell * 0.33, 'rgba(226,84,58,.14)', 4, 'rgba(178,58,38,.5)');
    if (b.target >= 0) { const p = C_(b.target); target(g, p.x, p.y, cell, t); }
    for (const [q, id] of b.buttons) { const p = C_(q); plate(g, p.x, p.y, cell, id, !!(s.open & (1 << id))); }
    for (const q of b.walls) { const p = C_(q); wall(g, p.x, p.y, cell); }
    for (const [q, id] of b.doors) { const p = C_(q); door(g, p.x, p.y, cell, id, !!(s.keys & (1 << id))); }
    for (const [q, id] of b.gates) { const p = C_(q); gate(g, p.x, p.y, cell, id, !!(s.open & (1 << id))); }
    for (const [q, id] of b.keys) if (!(s.keys & (1 << id))) { const p = C_(q); keyPic(g, p.x, p.y, cell, id, t); }
    b.items.forEach((q, i) => { if (!(s.got & (1 << i))) { const p = C_(q); goalItem(g, i + info.n, p.x, p.y, cell, t); } });
    for (const q of s.crates) { const p = C_(q); crate(g, p.x, p.y, cell); }
    if (b.cargo >= 0 && !s.carry) { const p = C_(s.cargo); parcel(g, p.x, p.y, cell); }
  }
  function drawRobot(g: G) {
    let p = C_(s.p), lift = 0, mood = won ? 1 : 0, rot = 0;
    if (anim && anim.t < anim.dur) {
      const k = (anim.t / anim.dur) * (anim.pts.length - 1), i = Math.min(anim.pts.length - 2, Math.floor(k)), f = ease(k - i), A = anim.pts[i], B = anim.pts[i + 1];
      p = { x: A.x + (B.x - A.x) * f, y: A.y + (B.y - A.y) * f };
      lift = anim.jump ? Math.sin((k - i) * Math.PI) * cell * 0.8 : Math.abs(Math.sin((k - i) * Math.PI * 2)) * 5;
      rot = Math.sin(anim.t * 22) * 0.06;
    }
    if (bumpT < 0.9 && bumpDir) {
      const k = Math.sin(clamp(bumpT / 0.35, 0, 1) * Math.PI) * cell * 0.3;
      p = { x: p.x + VEC[bumpDir][0] * k, y: p.y + VEC[bumpDir][1] * k }; rot = Math.sin(bumpT * 28) * 0.25 * (1 - bumpT); mood = 2;
      for (let i = 0; i < 3; i++) star(g, p.x + Math.cos(t * 7 + i * 2.1) * cell * 0.35, p.y - cell * 0.5 + Math.sin(t * 7 + i * 2.1) * 10, 12, C.yellow, 3, t * 5);
    }
    at(g, p.x, p.y + cell * 0.42 - lift, () => at(g, 0, 0, () => robot(g, 0, 0, cell * 0.94, t, mood), 0, face, 1), rot);
    if (s.carry) parcel(g, p.x, p.y - cell * 0.58 - lift, cell * 0.8);
    else if (b.cargo >= 0 && s.cargo === s.p && s.cargo !== b.target) parcel(g, p.x + cell * 0.22, p.y + cell * 0.24, cell * 0.75);
  }

  return {
    update(dt) {
      t += dt; bumpT += dt; for (const q of btns) q.update(dt);
      if (anim) anim.t += dt;
      if (won) { won += dt; if (!sent && won > 0.8) { sent = true; ctx.win(); } return; }
      if (fail > 0) { fail -= dt; if (fail <= 0) { fail = 0; reset(); } return; }
      if (queue) {
        wait -= dt;
        if (wait > 0 || (anim && anim.t < anim.dur)) return;
        if (qi >= queue.length) { queue = null; fail = 0.6; ctx.sfx.nope(); return; }
        const e = queue[qi++]; active = e.at; wait = STEP;
        if (!doStep(e.op)) { queue = null; fail = 1; }
      }
    },
    draw(g, v) {
      bench(g, v, '#f8d9cb', 'rgba(178,58,38,.12)');
      drawBoard(g); drawRobot(g);
      if (playB) playB.pulse = !running() && !won && !!simulate(b, prog)?.won;
      if (!lv.direct) {
        box(g, 40, 599, 1120, 186, 26, C.dark);
        // freie Plätze
        const free = lv.slots - count();
        for (let i = 0; i < Math.min(free, 22 - prog.length); i++) {
          const q = slot(prog.length + i); g.setLineDash([10, 10]); rr(g, q.x - 43, q.y - 38, 86, 76, 16); ink(g, null, 4, 'rgba(255,244,220,.55)'); g.setLineDash([]);
        }
        let inLoop = false;
        prog.forEach((tk, i) => {
          if (tk === 'L2' || tk === 'L3') inLoop = true;
          const q = slot(i), on = running() && active === i;
          card(g, tk, q.x, q.y - (on ? 8 : cardDown === i ? -3 : 0), on, inLoop);
          if (tk === 'E') inLoop = false;
        });
      }
      for (const q of btns) q.draw(g);
    },
    down(p) {
      for (const q of btns) if (q.down(p)) { pressed = q; return true; }
      if (!running() && !won) { cardDown = cardAt(p); if (cardDown >= 0) { ctx.sfx.tap(); return true; } }
      const r = C_(s.p);
      if (Math.hypot(p.x - r.x, p.y - r.y) < cell * 0.6) { ctx.sfx.bell(); ctx.fx.sparks(r.x, r.y - cell * 0.4, 8); return true; }
      ctx.sfx.tap(); ctx.fx.puff(p.x, p.y, 4); return false;
    },
    move() {},
    up(p) {
      if (pressed) { pressed.up(p); pressed = null; }
      else if (cardDown >= 0) { if (cardAt(p) === cardDown && !running()) removeCard(cardDown); }
      cardDown = -1;
    },
    hint,
  };
}

const INTRO: Record<Feature, string> = {
  direct: 'Tipp auf die Pfeile und hol das Teil!',
  seq: 'Leg die Pfeile aneinander und drück auf Los!',
  walls: 'Finde den Weg um die Blöcke!',
  collect: 'Sammle alle Teile ein!',
  key: 'Erst den Schlüssel holen, dann durch die Tür!',
  gate: 'Fahr auf den Schalter, dann geht das Tor auf!',
  crate: 'Schieb die Kiste aus dem Weg!',
  belt: 'Das Förderband fährt dich ein Stück mit!',
  loop: 'Wenig Platz! Nimm die Karte mit dem Kreispfeil.',
  jump: 'Spring über das Loch! Erst den Sprung, dann den Pfeil.',
  grab: 'Heb das Paket mit dem Greifer auf und bring es zum Stern!',
};

const world: World & { thumb(g: G, l: LevelInfo, x: number, y: number, s: number, done: boolean): void } = {
  id: 'robot', title: 'Roboter steuern', color: '#f0a58f', dark: C.redD,
  icon(g, x, y, s, t) {
    at(g, x, y, () => { robot(g, -14, 46, 90, t, 0); arrow(g, 34, -18 + Math.sin(t * 4) * 5, 38, 'U', C.yellow); }, 0, s / 100);
  },
  levels: makeLevels('robot', [16, 22, 22]),
  intro: (l) => INTRO[build(l).feature],
  create,
  thumb(g, l, x, y, s) {
    const f = build(l).feature;
    at(g, x, y, () => {
      if (f === 'direct') { arrow(g, 0, 0, 62, (['R', 'U', 'L'] as const)[l.n % 3], C.blue); }
      else if (f === 'seq') { arrow(g, -22, 4, 40, 'U', C.blue); arrow(g, 22, 4, 40, 'R', C.blue); }
      else if (f === 'walls') { wall(g, -18, -16, 36); wall(g, 18, 20, 36); goalItem(g, 0, 20, -18, 40, 0); }
      else if (f === 'collect') { goalItem(g, 0, -24, 8, 52, 0); goalItem(g, 1, 6, -12, 52, 0); goalItem(g, 2, 26, 18, 52, 0); }
      else if (f === 'key') keyPic(g, 0, 0, 80, l.n % 3, 0);
      else if (f === 'gate') gate(g, 0, 2, 66, l.n % 3, false);
      else if (f === 'crate') crate(g, 0, 0, 76);
      else if (f === 'belt') belt(g, 0, 0, 68, 'R', 0);
      else if (f === 'loop') loopSign(g, 0, 0, 80, 3, C.orange);
      else if (f === 'jump') { pit(g, 0, 16, 40); arrow(g, 0, -10, 44, 'R', C.purple, true); }
      else { claw(g, 0, -18, 46); parcel(g, 0, 18, 80); }
    }, 0, s / 90);
  },
};
export default world;
