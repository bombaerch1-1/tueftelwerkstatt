import type { G, LevelInfo, Pt, Puzzle, PuzzleCtx, World } from '../../core/types';
import { makeLevels } from '../../core/types';
import { C, at, bench, box, bulb, circle, gear, hand, line, poly, star } from '../../core/art';
import { rng } from '../../core/util';
import type { Act, Make } from './common';
import { button, hammer, lamps, nuts, pump, tank } from './tap';
import { bolts, cables, crank, lever, saw, screws, sort } from './move';
import { paint, trace, wipe } from './brush';

const KINDS = { button, nuts, lamps, pump, tank, bolts, wipe, hammer, lever, trace, crank, cables, paint, saw, screws, sort } satisfies Record<string, Make>;
type Kind = keyof typeof KINDS;

const INTRO: Record<Kind, string> = {
  button: 'Tipp auf den großen Knopf!',
  nuts: 'Tipp alle Muttern an!',
  lamps: 'Mach alle Lampen an!',
  pump: 'Halte den Knopf gedrückt und pump den Ballon auf!',
  tank: 'Halte den Knopf gedrückt und füll das Wasser ein!',
  bolts: 'Zieh jedes Teil in sein Loch!',
  wipe: 'Wisch alles blitzblank!',
  hammer: 'Klopf die Nägel ganz hinein!',
  lever: 'Schieb die Hebel bis zum gelben Strich!',
  trace: 'Fahr mit dem Finger den Weg entlang!',
  crank: 'Dreh im Kreis!',
  cables: 'Steck jeden Stecker in die passende Buchse!',
  paint: 'Mal den Roboter an!',
  saw: 'Säge hin und her!',
  screws: 'Dreh die Schrauben im Kreis fest!',
  sort: 'Leg die Schrauben in die passenden Kisten!',
};
const PLAN: [Kind[], Kind[], Kind[]] = [
  ['button', 'nuts', 'lamps', 'pump', 'bolts', 'wipe', 'hammer', 'lever', 'trace', 'crank', 'cables', 'paint', 'saw', 'screws', 'sort', 'tank'],
  ['nuts', 'bolts', 'trace', 'lamps', 'screws', 'wipe', 'cables', 'sort', 'pump', 'crank', 'paint', 'hammer'],
  ['lever', 'trace', 'lamps', 'sort', 'tank', 'saw', 'cables', 'screws', 'paint', 'crank', 'pump', 'bolts'],
];
const kindOf = (l: LevelInfo) => PLAN[l.tier - 1][l.n - 1];
/** Wie oft kam diese Tätigkeit in der Stufe schon vor, plus Zusatz für spätere Level. */
const variant = (l: LevelInfo) => (l.tier === 1 ? (l.n > 9 ? 1 : 0) : l.n > 6 ? 1 : 0);

const HINT_EXTRA: Partial<Record<Kind, (l: LevelInfo) => string>> = {
  lamps: (l) => (l.tier > 1 ? 'Ein Schalter schaltet auch die Nachbarlampe!' : ''),
  tank: (l) => (l.tier === 3 ? 'Nur bis zum roten Strich!' : ''),
  pump: (l) => (l.tier === 3 ? 'Nur so groß wie der gestrichelte Kreis!' : ''),
  paint: (l) => (l.tier === 3 ? 'Nimm zuerst die Farbe mit dem gleichen Zeichen!' : ''),
  crank: (l) => (l.tier > 1 ? 'In Pfeilrichtung!' : ''),
  sort: (l) => (l.tier === 3 ? 'Achte auf groß und klein!' : ''),
};

function create(level: LevelInfo, ctx: PuzzleCtx): Puzzle {
  const act: Act = KINDS[kindOf(level)](ctx, variant(level), level.tier, rng(level.id));
  let t = 0, k = 0, won = false;
  return {
    update(dt) {
      t += dt; act.update(dt);
      if (act.done()) { k += dt; if (!won && k > 0.9) { won = true; ctx.win(); } }
    },
    draw(g, v) {
      bench(g, v, '#cfeee3');
      g.fillStyle = 'rgba(143,214,191,.45)'; g.fillRect(v.x, 735, v.w, v.y + v.h - 735);
      act.draw(g, t, k);
    },
    down(p) {
      if (act.down(p)) return true;
      ctx.fx.puff(p.x, p.y, 5); ctx.sfx.tap(); return false;
    },
    move(p: Pt) { act.move(p); },
    up(p: Pt) { act.up(p); },
    hint: () => (act.done() ? null : act.hint()),
  };
}

function pictogram(g: G, kind: Kind, t: number) {
  switch (kind) {
    case 'button': g.beginPath(); g.arc(0, 8, 34, Math.PI, 0); g.closePath(); g.fillStyle = C.red; g.fill(); g.lineWidth = 5; g.strokeStyle = C.ink; g.stroke(); box(g, -42, 8, 84, 22, 8, C.metal); break;
    case 'nuts': gear(g, -14, -8, 28, 6, 0.3, C.yellow, 4); circle(g, 20, 16, 20, C.sky, 4); circle(g, 26, -24, 10, C.sky, 3); break;
    case 'lamps': bulb(g, 0, -8, 34, true); break;
    case 'pump': g.beginPath(); g.ellipse(0, -10, 26, 32, 0, 0, 7); g.fillStyle = C.red; g.fill(); g.lineWidth = 5; g.strokeStyle = C.ink; g.stroke(); line(g, [0, 22, 6, 32, -2, 42], C.ink, 4); break;
    case 'tank': box(g, -30, -34, 60, 70, 10, C.white); box(g, -26, 0, 52, 32, 6, C.water, 3); break;
    case 'bolts': circle(g, -20, -16, 20, C.red, 4); box(g, 2, -34, 34, 34, 5, C.blue, 4); poly(g, [0, 2, 24, 38, -24, 38], C.yellow, 4); break;
    case 'wipe': box(g, -36, -32, 66, 58, 8, C.sky); box(g, -6, 4, 46, 30, 10, C.yellow, 4); break;
    case 'hammer': line(g, [-4, -4, 26, 30], C.ink, 16); line(g, [-4, -4, 26, 30], C.wood, 7); at(g, -8, -10, () => box(g, -30, -13, 60, 28, 6, C.dark), -0.75); break;
    case 'lever': box(g, -9, -38, 18, 76, 9, C.dark, 4); box(g, -28, -22, 56, 30, 12, C.red, 4); break;
    case 'trace': line(g, [-36, 24, -14, -20, 10, 20, 34, -24], C.ink, 18); line(g, [-36, 24, -14, -20, 10, 20, 34, -24], C.yellow, 8); break;
    case 'crank': gear(g, 0, 0, 34, 10, t, C.orange, 4); circle(g, Math.cos(t) * 24, Math.sin(t) * 24, 9, C.yellow, 3); break;
    case 'cables': line(g, [-38, 30, -10, 30, -12, 0, 8, -2], C.ink, 14); line(g, [-38, 30, -10, 30, -12, 0, 8, -2], C.red, 6); box(g, 4, -20, 26, 34, 8, C.red, 4); box(g, 30, -12, 10, 6, 2, C.yellow, 3); box(g, 30, 2, 10, 6, 2, C.yellow, 3); break;
    case 'paint': box(g, -16, -16, 32, 52, 10, C.purple, 4); box(g, -9, -30, 18, 14, 4, C.metal, 3); circle(g, 24, -30, 6, C.purple, 0); circle(g, 34, -18, 4, C.purple, 0); break;
    case 'saw': poly(g, [-40, -14, 14, -14, 14, 14, 4, 4, -5, 14, -14, 4, -23, 14, -32, 4, -40, 14], C.metal, 4); box(g, 12, -22, 28, 42, 10, C.red, 4); break;
    case 'screws': circle(g, 0, 0, 32, C.metal, 5); box(g, -22, -6, 44, 12, 4, C.ink, 0); box(g, -6, -22, 12, 44, 4, C.ink, 0); break;
    case 'sort': box(g, -40, 4, 36, 32, 6, C.blue, 4); box(g, 4, 4, 36, 32, 6, C.blue, 4); star(g, -22, -18, 16, C.yellow, 3); circle(g, 22, -18, 13, C.red, 3); break;
  }
}

const world: World & { thumb(g: G, l: LevelInfo, x: number, y: number, s: number, done: boolean): void } = {
  id: 'touch', title: 'Erste Griffe', color: C.mint, dark: C.greenD,
  icon(g, x, y, s, t) {
    at(g, x, y, () => {
      gear(g, -12, -12, 30, 9, t, C.yellow, 4); gear(g, 26, -26, 18, 7, -t * 1.6, C.orange, 4);
      const press = t % 1.6 < 0.3;
      at(g, 0, 0, () => hand(g, 0, 0, press), 0, 0.42);
    }, 0, s / 100);
  },
  levels: makeLevels('touch', [16, 12, 12]),
  intro: (l) => [INTRO[kindOf(l)], HINT_EXTRA[kindOf(l)]?.(l)].filter(Boolean).join(' '),
  create,
  thumb(g, l, x, y, s) { at(g, x, y, () => pictogram(g, kindOf(l), 0), 0, s / 90); },
};
export default world;
