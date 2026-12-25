import type { G, Gesture, LevelInfo, Pt, PuzzleCtx, World } from '../src/core/types';
import { Fx } from '../src/core/fx';
import { Sfx } from '../src/core/sfx';

/** Canvas-Attrappe: jeder Zeichenbefehl ist erlaubt, NaN-Koordinaten fallen auf. */
export function fakeG(): G {
  const grad = { addColorStop() {} };
  return new Proxy({} as any, {
    get: (o, k) => k in o ? o[k] : (...a: unknown[]) => {
      if (a.some((v) => typeof v === 'number' && !Number.isFinite(v))) throw new Error(`NaN in ${String(k)}(${a.join(',')})`);
      return String(k).startsWith('create') ? grad : k === 'measureText' ? { width: 10 } : undefined;
    },
    set: (o, k, v) => { o[k] = v; return true; },
  });
}
export interface Result { won: boolean; moves: number; error?: string }
/** Spielt ein Level nur mit den Gesten, die hint() vorschlägt – genau wie ein Kind, das der Hand folgt. */
export function play(w: World, l: LevelInfo, maxMoves = 90, jitter = 0): Result {
  let won = false; const g = fakeG(), view = { x: -80, y: -40, w: 1360, h: 880 };
  const ctx: PuzzleCtx = { win: () => { won = true; }, say: () => {}, sfx: new Sfx(), fx: new Fx() };
  const p = w.create(l, ctx); const run = (s: number) => { for (let i = 0; i < s * 60 && !won; i++) p.update(1 / 60); };
  let s = 7; const j = () => { s = (s * 16807) % 2147483647; return (s / 2147483647 - 0.5) * 2 * jitter; };
  const near = (q: Pt): Pt => ({ x: q.x + j(), y: q.y + j() });
  const act = (h: Gesture) => {
    const pts = h.kind === 'drag' ? h.path : [h.at];
    for (const q of pts) if (!(q.x >= 0 && q.x <= 1200 && q.y >= 0 && q.y <= 800)) throw new Error(`Geste außerhalb der Bühne: ${JSON.stringify(q)}`);
    p.down(near(pts[0])); p.update(1 / 60);
    if (h.kind === 'hold') run(h.secs);
    for (let i = 1; i < pts.length; i++) for (let k = 1; k <= 8; k++) { p.move({ x: pts[i - 1].x + ((pts[i].x - pts[i - 1].x) * k) / 8, y: pts[i - 1].y + ((pts[i].y - pts[i - 1].y) * k) / 8 }); p.update(1 / 60); }
    p.up(near(pts[pts.length - 1]));
  };
  let moves = 0, wait = 0;
  try {
    p.draw(g, view); run(0.5); if (won) return { won: false, moves: 0, error: 'löst sich ohne Zutun' };
    while (!won && moves < maxMoves && wait < 40) { const h = p.hint(); if (h) { act(h); moves++; wait = 0; run(0.4); } else { wait++; run(1); } p.draw(g, view); }
    p.exit?.();
  } catch (e) { return { won, moves, error: String((e as Error).stack).slice(0, 400) }; }
  return { won, moves };
}
