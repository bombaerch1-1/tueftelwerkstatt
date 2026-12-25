import type { G } from '../../core/types';
import { C, at, line, screw } from '../../core/art';
import { store } from '../../core/store';
import type { Rng } from '../../core/util';
import { CELL, PARTS, beltDraw, drop, has, paint, part, type PS } from './parts';

export const COLS = 9, ROWS = 5;
/** Eine Zelle: Spalte, Zeile, Teil, Lackfarbe, Fahrer in der Kabine */
export interface Cell { x: number; y: number; p: string; c?: number; d?: string }
export type Vehicle = Cell[];
const DIRS = [[0, 1], [0, -1], [-1, 0], [1, 0]] as const;
export const cellAt = (v: Vehicle, x: number, y: number) => v.find((c) => c.x === x && c.y === y);
export const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const touches = (v: Vehicle, x: number, y: number) => v.some((c) => Math.abs(c.x - x) + Math.abs(c.y - y) === 1);

export function comps(v: Vehicle): Cell[][] {
  const seen = new Set<Cell>(), out: Cell[][] = [];
  for (const s of v) {
    if (seen.has(s)) continue; const q = [s]; seen.add(s);
    for (let i = 0; i < q.length; i++) for (const [dx, dy] of DIRS) { const n = cellAt(v, q[i].x + dx, q[i].y + dy); if (n && !seen.has(n)) { seen.add(n); q.push(n); } }
    out.push(q);
  }
  return out.sort((a, b) => b.length - a.length);
}
/** Nächste freie Zelle, die an v grenzt (bei leerem Fahrzeug: die Zelle selbst). */
export function freeSpot(v: Vehicle, x: number, y: number): { x: number; y: number } | null {
  let best: { x: number; y: number } | null = null, bd = 1e9;
  for (let cx = 0; cx < COLS; cx++) for (let cy = 0; cy < ROWS; cy++) {
    if (cellAt(v, cx, cy) || (v.length && !touches(v, cx, cy))) continue;
    const d = Math.hypot(cx - x, cy - y); if (d < bd) { bd = d; best = { x: cx, y: cy }; }
  }
  return best;
}
/** Lose Gruppen rutschen an den größten Teil heran. Verändert die Zellen direkt; true = etwas bewegt. */
export function settle(v: Vehicle): boolean {
  let moved = false;
  for (let guard = 0; guard < 50; guard++) {
    const cs = comps(v); if (cs.length < 2) break; moved = true;
    const main = cs[0], loose = cs[1], rest = v.filter((c) => !loose.includes(c)); let best: [number, number] | null = null, bd = 99;
    for (let dx = -COLS; dx <= COLS; dx++) for (let dy = -ROWS; dy <= ROWS; dy++) {
      const d = Math.abs(dx) + Math.abs(dy); if (d >= bd) continue;
      if (loose.every((c) => inside(c.x + dx, c.y + dy) && !cellAt(rest, c.x + dx, c.y + dy)) && loose.some((c) => touches(main, c.x + dx, c.y + dy))) { best = [dx, dy]; bd = d; }
    }
    if (best) for (const c of loose) { c.x += best[0]; c.y += best[1]; }
    else { const c = loose[0], s = freeSpot(main, c.x, c.y); if (!s) break; const o = cellAt(v, s.x, s.y); if (o) { o.x = c.x; o.y = c.y; } c.x = s.x; c.y = s.y; }
  }
  return moved;
}
/** Beliebige gespeicherte Daten → gültiges Fahrzeug. */
export function clean(d: unknown): Vehicle {
  const out: Vehicle = []; if (!Array.isArray(d)) return out;
  for (const c of d) if (c && Number.isInteger(c.x) && Number.isInteger(c.y) && inside(c.x, c.y) && has(c.p) && !cellAt(out, c.x, c.y)) out.push({ x: c.x, y: c.y, p: c.p, ...(Number.isInteger(c.c) ? { c: c.c } : {}), ...(typeof c.d === 'string' && has(c.d) ? { d: c.d } : {}) });
  return out;
}
export const copy = (v: Vehicle): Vehicle => v.map((c) => ({ ...c }));

/** "teil:farbe:fahrer", Punkt = leer, unterste Zeile = Räder */
function map(...rows: string[]): Vehicle {
  const v: Vehicle = [], w = Math.max(...rows.map((r) => r.trim().split(/\s+/).length)), x0 = Math.floor((COLS - w) / 2);
  rows.forEach((r, i) => r.trim().split(/\s+/).forEach((k, x) => { if (k === '.') return; const [p, c, d] = k.split(':'); v.push({ x: x + x0, y: ROWS - rows.length + i, p, ...(c ? { c: +c } : {}), ...(d ? { d } : {}) }); }));
  return v;
}
export interface Example { name: string; v: Vehicle }
export const EXAMPLES: Example[] = [
  { name: 'Auto', v: map('. carcab:0:robot horn', 'emotor:3 metal:0 nose:0', 'wmed . wmed') },
  { name: 'Monstertruck', v: map('flag:4 . bus:4:bear light', 'gas:0 brick:4 metal:4 nose:4', 'spring . . spring', 'wmonster . . wmonster') },
  { name: 'Traktor', v: map('flower tractor:2:duck chimney .', 'metal:2 barrel:1 steam:2 shovel', 'wbig:1 . wmed:1 .') },
  { name: 'Feuerwehr', v: map('water ladder ladder siren .', 'metal:0 metal:0 gas:0 carcab:0:cat horn', 'wmed:1 . . wmed:1 .') },
  { name: 'Raketenauto', v: map('. antenna . .', 'rocket:0 rocketcab:8:owl slope:3 .', 'rocket:3 metal:3 beam:3 nose:0', '. wbig:0 . wsmall:0') },
  { name: 'Dampflok', v: map('treehouse:0:bear . chimney .', 'brick:0 steam:1 barrel:3 drill', 'wbig:0 wmed:0 wmed:0 .') },
  { name: 'Ballonflieger', v: map('balloon:0 . balloon:1', 'prop:1 dome:3:frog slope:3', 'wings:8 beam:3 beam:3', '. wsmall:0 wsmall:0') },
  { name: 'Quatschmobil', v: map('duck . disco jack:4', 'cheese cushion:6 music bubbles', 'windup:1 wood:7 beam:5 confetti', 'wsquare wegg . wflower') },
];

/** Zufälliges, garantiert zusammenhängendes Fahrzeug (Tests, Wunderkiste). */
export function randomVehicle(r: Rng, wild = false): Vehicle {
  const v: Vehicle = []; const n = r.int(1, wild ? 24 : 12);
  const pool = PARTS.filter((p) => p.kind !== 'wheel');
  for (let i = 0; i < n; i++) { const s = freeSpot(v, r.int(1, COLS - 2), r.int(1, ROWS - (wild ? 1 : 2))); if (s) v.push({ ...s, p: r.pick(pool).id, c: r.int(0, 8) }); }
  const wheels = PARTS.filter((p) => p.kind === 'wheel');
  for (const c of copy(v)) if (c.y + 1 < ROWS && !cellAt(v, c.x, c.y + 1) && r.next() < 0.6) v.push({ x: c.x, y: c.y + 1, p: r.pick(wheels).id, c: r.int(0, 8) });
  return v;
}

export interface DrawOpts {
  t: number; run?: number; mood?: number; spin?(i: number): number; on?(c: Cell): number;
  /** Verschiebung (in Zellen) und Größe je Teil */ off?(i: number): { x: number; y: number; k?: number }; hide?: Cell | null;
}
const Z = { x: 0, y: 0, k: 1 };
/** Zeichnet das Fahrzeug; Mitte von Zelle (0,0) liegt im Ursprung, 90 Einheiten je Zelle. */
export function drawVehicle(g: G, v: Vehicle, o: DrawOpts) {
  const ps = (c: Cell, i: number): PS => { const [col, d] = paint(part(c.p), c.c); return { t: o.t, c: col, d, on: o.on?.(c) ?? 0, run: o.run ?? 0, spin: o.spin?.(i) ?? 0, drv: c.d, mood: o.mood ?? 0 }; };
  const pos = (c: Cell, i: number) => { const f = o.off?.(i) ?? Z; return { x: (c.x + f.x) * CELL, y: (c.y + f.y + drop(part(c.p))) * CELL, k: f.k ?? 1 }; };
  const isBlock = (c: Cell) => { const k = part(c.p).kind; return k === 'block' || k === 'cabin'; };
  // Halterungen: jedes Teil ist sichtbar angeschraubt
  v.forEach((c, i) => {
    if (c === o.hide || isBlock(c)) return; const p = part(c.p), wheel = p.kind === 'wheel';
    const ds = wheel ? [DIRS[1], DIRS[2], DIRS[3], DIRS[0]] : DIRS;
    const n = (b: boolean) => { for (const d of ds) { const q = cellAt(v, c.x + d[0], c.y + d[1]); if (q && q !== o.hide && (!b || isBlock(q) || part(q.p).kind !== 'wheel')) return q; } return null; };
    const q = n(true) ?? n(false); if (!q) return; if (!wheel && q.y > c.y) return;
    const a = pos(c, i), b = pos(q, v.indexOf(q)), k = wheel ? 0.62 : 0.55, e = [a.x, a.y, a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k];
    line(g, e, C.ink, 20); line(g, e, C.metalD, 11);
  });
  const layer = (f: (c: Cell) => boolean) => v.forEach((c, i) => { if (c === o.hide || !f(c)) return; const q = pos(c, i); at(g, q.x, q.y, () => part(c.p).draw(g, ps(c, i)), 0, q.k); });
  const kind = (c: Cell) => part(c.p).kind, over = (c: Cell) => c.p === 'wings' || c.p === 'crane' || c.p === 'shovel';
  layer((c) => !isBlock(c) && kind(c) !== 'wheel' && !over(c)); layer(isBlock);
  v.forEach((c, i) => { // Schrauben zwischen Bausteinen
    if (c === o.hide || !isBlock(c)) return; const r = cellAt(v, c.x + 1, c.y), d = cellAt(v, c.x, c.y + 1), a = pos(c, i);
    if (r && r !== o.hide && isBlock(r)) screw(g, a.x + 45, a.y, 7, i); if (d && d !== o.hide && isBlock(d)) screw(g, a.x, a.y + 45, 7, i + 1);
  });
  layer((c) => kind(c) === 'wheel' && c.p !== 'track');
  // Raupen verbinden sich zu einer langen Kette
  v.forEach((c, i) => {
    if (c.p !== 'track' || c === o.hide) return; const l = cellAt(v, c.x - 1, c.y); if (l && l.p === 'track' && l !== o.hide) return;
    let n = c.x; for (let r = cellAt(v, n + 1, c.y); r && r.p === 'track' && r !== o.hide; r = cellAt(v, n + 1, c.y)) n++;
    const a = pos(c, i); if (n === c.x) { at(g, a.x, a.y, () => part('track').draw(g, ps(c, i)), 0, a.k); return; }
    at(g, a.x, a.y, () => {
      beltDraw(g, -41, (n - c.x) * CELL + 41, o.spin?.(i) ?? 0);
      for (let x = c.x; x <= n; x++) { const q = cellAt(v, x, c.y)!; at(g, (x - c.x) * CELL, 0, () => { const s = ps(q, i); wheelIn(g, s); }); if (x < n) at(g, (x - c.x + 0.5) * CELL, 14, () => wheelIn(g, ps(q, i), 0.45)); }
    });
  });
  layer(over);
}
function wheelIn(g: G, s: PS, k = 1) { at(g, 0, 0, () => { g.beginPath(); g.arc(0, 0, 25, 0, 7); g.fillStyle = s.c; g.fill(); g.lineWidth = 4; g.strokeStyle = C.ink; g.stroke(); for (let i = 0; i < 3; i++) { const a = i * 1.047; line(g, [Math.cos(a) * 18, Math.sin(a) * 18, -Math.cos(a) * 18, -Math.sin(a) * 18], s.d, 5); } g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fillStyle = C.cream; g.fill(); g.stroke(); }, s.spin, k); }

export function bounds(v: Vehicle) {
  let x0 = 99, y0 = 99, x1 = -99, y1 = -99;
  for (const c of v) { const p = part(c.p), r = p.kind === 'wheel' ? Math.max(0.5, p.r!) : 0.5; x0 = Math.min(x0, c.x - r); x1 = Math.max(x1, c.x + r); y0 = Math.min(y0, c.y - 0.55); y1 = Math.max(y1, c.y + drop(p) + (p.kind === 'wheel' ? p.r! : 0.5)); }
  return { x0, y0, x1, y1 };
}
/** Vorschaubild: steht mit den Rädern auf (x, unten), passt in w×h. */
export function thumb(g: G, v: Vehicle, x: number, bottom: number, w: number, h: number, t: number, run = 0) {
  if (!v.length) return; const b = bounds(v), k = Math.min(w / ((b.x1 - b.x0) * CELL), h / ((b.y1 - b.y0) * CELL), 0.8);
  at(g, x, bottom, () => { g.translate(-((b.x0 + b.x1) / 2) * CELL, -b.y1 * CELL); drawVehicle(g, v, { t, run, spin: () => (run ? t * 6 : 0) }); }, 0, k);
}

// ---------- Speichern: 6 Garagenplätze, das aktuelle Fahrzeug wird laufend gesichert ----------
export interface Save { cur: Vehicle; sel: number; slots: (Vehicle | null)[]; theme: number }
export function load(): Save {
  const d = store.getSave<Partial<Save>>('vehicles');
  if (!d || !Array.isArray(d.slots)) { const v = copy(EXAMPLES[0].v); return { cur: v, sel: 0, slots: [copy(v), null, null, null, null, null], theme: 0 }; }
  const slots = Array.from({ length: 6 }, (_, i) => { const s = clean(d.slots![i]); return s.length ? s : null; });
  const sel = Number.isInteger(d.sel) && d.sel! >= 0 && d.sel! < 6 ? d.sel! : -1;
  return { cur: clean(d.cur), sel, slots, theme: Number.isInteger(d.theme) ? Math.max(0, d.theme!) % 6 : 0 };
}
export function persist(s: Save) { if (s.sel >= 0) s.slots[s.sel] = s.cur.length ? copy(s.cur) : null; store.setSave('vehicles', JSON.parse(JSON.stringify(s))); }
/** Neues Fahrzeug auf die Werkbank: belegt den nächsten freien Platz, überschreibt nie ein eigenes. */
export function openCopy(s: Save, v: Vehicle) {
  persist(s); const same = JSON.stringify(s.cur), plain = s.sel >= 0 && EXAMPLES.some((e) => JSON.stringify(e.v) === same); // unveränderte Idee: Platz weiterverwenden
  s.cur = copy(v); if (!plain) s.sel = s.slots.findIndex((x) => !x); persist(s);
}
