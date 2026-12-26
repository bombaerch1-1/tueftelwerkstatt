import { makeLevels, type G, type Gesture, type LevelInfo, type Pt, type Puzzle, type PuzzleCtx, type View, type World } from '../../core/types';
import { C, at, bench, box, circle, glow, line, rr, screw, star } from '../../core/art';
import { Drag } from '../../core/ui';
import { dist, pop, rng } from '../../core/util';
import { build, type Board, type Part } from './levels';
import { CONDUCTORS, cat, drawPart, isDevice, isLink, type Kind } from './parts';

interface Piece { kind: Kind; home: Pt; slot: Part | null; closed: boolean; pop: number }

/** Echte Netzwerkberechnung: Knotenpotentiale eines Widerstandsnetzes, Batterie = Spannungsquelle. Liefert Strom je Kante. */
export function solve(board: Board, kindOf: (p: Part) => Kind | null, closedOf: (p: Part) => boolean, sel: number): number[] {
  const N = board.nodes, E = board.edges;
  const res = E.map((e) => {
    const p = e.part; if (!p) return 0.001;
    if (p.type === 'sel') return p.branch === sel ? 0.001 : 0;
    if (p.type === 'battery') return 0;
    const k = kindOf(p); if (!k) return 0;
    if (k === 'switch') return closedOf(p) ? 0.001 : 0;
    if (isDevice(k)) return 1;
    return (CONDUCTORS as string[]).includes(k) ? 0.001 : 0;
  });
  const bat = E.find((e) => e.part?.type === 'battery')!;
  if (!kindOf(bat.part!)) return E.map(() => 0);
  const M = Array.from({ length: N }, () => new Array<number>(N + 1).fill(0));
  for (let i = 0; i < N; i++) M[i][i] = 1e-9;
  E.forEach((e, i) => { if (!res[i]) return; const c = 1 / res[i]; M[e.a][e.a] += c; M[e.b][e.b] += c; M[e.a][e.b] -= c; M[e.b][e.a] -= c; });
  for (const [node, v] of [[bat.b, 1], [bat.a, 0]] as const) { M[node].fill(0); M[node][node] = 1; M[node][N] = v; }
  for (let c = 0; c < N; c++) {
    let p = c; for (let r = c + 1; r < N; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < N; r++) if (r !== c && M[r][c]) { const f = M[r][c] / M[c][c]; for (let k = c; k <= N; k++) M[r][k] -= f * M[c][k]; }
  }
  const V = M.map((row, i) => row[N] / row[i]);
  const I = E.map((e, i) => (res[i] && e !== bat ? (V[e.a] - V[e.b]) / res[i] : 0));
  // Strom durch die Batterie (Minus -> Plus) = was am Pluspol abfließt
  const bi = E.indexOf(bat);
  I[bi] = E.reduce((s, e, i) => (i === bi ? s : s + (e.a === bat.b ? I[i] : e.b === bat.b ? -I[i] : 0)), 0);
  return I.map((v) => (Math.abs(v) < 0.005 ? 0 : v));
}

class Power implements Puzzle {
  private t = 0; private done = 0; private sent = false; private board: Board; private pieces: Piece[]; private sel: number;
  private I: number[] = []; private drag: Drag<Piece>; private phase = 0; private wasOn = new Set<Part>(); private hum = 0; private wob: { p: Piece; t: number } | null = null;
  private sw = new Map<Part, boolean>();
  constructor(private level: LevelInfo, private ctx: PuzzleCtx) {
    this.board = build(level); const r = rng(level.id + 'tray');
    this.sel = this.board.selStart;
    for (const e of this.board.edges) if (e.part?.type === 'fixed' && e.part.kind === 'switch') this.sw.set(e.part, e.part.startClosed!);
    const kinds = r.shuffle(this.board.tray), n = kinds.length, step = Math.min(170, 1040 / Math.max(1, n));
    this.pieces = kinds.map((kind, i) => ({ kind, home: { x: 600 + (i - (n - 1) / 2) * step, y: 708 }, slot: null, closed: false, pop: 0 }));
    this.drag = new Drag<Piece>({
      pick: (p) => { let best: Piece | null = null, bd = 74; for (const q of this.pieces) { const d = dist(p, this.pos(q)); if (d < bd) { bd = d; best = q; } } return best; },
      pos: (q) => this.pos(q),
      drop: (q, p) => this.drop(q, p),
      tap: (q) => { if (q.slot && q.kind === 'switch') { q.closed = !q.closed; ctx.sfx.click(); ctx.fx.sparks(q.slot.pos.x, q.slot.pos.y, 6); this.update(0); return true; } if (!q.slot && INS.has(q.kind)) this.react(q); return false; },
    });
    this.I = this.compute();
  }
  private pos(q: Piece): Pt { return q.slot ? q.slot.pos : q.home; }
  private react(q: Piece) { this.wob = { p: q, t: 0 }; if (q.kind === 'duck') this.ctx.sfx.quack(); }
  private slots() { return this.board.edges.map((e) => e.part).filter((p): p is Part => !!p && p.need !== undefined); }
  private occupant(s: Part) { return this.pieces.find((q) => q.slot === s) ?? null; }
  private fits(k: Kind, s: Part) { return s.need === 'link' ? isLink(k) : s.need === k; }
  private kindOf = (p: Part): Kind | null => (p.need !== undefined ? this.occupant(p)?.kind ?? null : p.kind!);
  private closedOf = (p: Part) => (p.need !== undefined ? !!this.occupant(p)?.closed : !!this.sw.get(p));
  private compute() { return solve(this.board, this.kindOf, this.closedOf, this.sel); }

  private drop(q: Piece, p: Pt) {
    let best: Part | null = null, bd = 105;
    for (const s of this.slots()) { const d = dist(p, s.pos); if (d < bd) { bd = d; best = s; } }
    if (best && this.fits(q.kind, best)) {
      const old = this.occupant(best); if (old && old !== q) { old.slot = q.slot; old.closed = false; if (old.slot && !this.fits(old.kind, old.slot)) old.slot = null; }
      if (q.slot !== best) q.closed = false;
      q.slot = best; q.pop = 0.001; this.ctx.sfx.snap(); this.ctx.fx.sparks(best.pos.x, best.pos.y, 10);
      if (INS.has(q.kind)) { this.react(q); this.ctx.sfx.nope(); }
    } else {
      if (best || p.y < 630) { this.ctx.sfx.nope(); this.ctx.fx.puff(p.x, p.y, 4); } else this.ctx.sfx.tap();
      if (p.y >= 630 || best) q.slot = null;
      q.closed = q.slot ? q.closed : false;
    }
    this.update(0);
  }

  private solved() {
    return this.board.edges.every((e, i) => {
      const p = e.part; if (!p?.goal) return true;
      const a = Math.abs(this.I[i]);
      return p.goal === 'on' ? !!this.kindOf(p) && a > 0.15 : a < 0.01;
    });
  }
  update(dt: number) {
    this.t += dt; this.phase += dt;
    this.I = this.compute();
    for (const q of this.pieces) if (q.pop) { q.pop += dt; if (q.pop > 0.4) q.pop = 0; }
    if (this.wob) { this.wob.t += dt; if (this.wob.t > 0.6) this.wob = null; }
    let motor = false, ring = false, siren = false;
    this.board.edges.forEach((e, i) => {
      const p = e.part; if (!p || p.type === 'battery' || p.type === 'sel') return;
      const k = this.kindOf(p); if (!k || !isDevice(k)) return;
      const on = Math.abs(this.I[i]) > 0.15;
      if (on && !this.wasOn.has(p)) { this.wasOn.add(p); this.ctx.sfx.power(); this.ctx.fx.sparks(p.pos.x, p.pos.y, 12); }
      if (!on) this.wasOn.delete(p);
      if (on && (k === 'fan' || k === 'carousel')) motor = true;
      if (on && k === 'bell') ring = true; if (on && k === 'siren') siren = true; if (on && k === 'radio') this.ctx.sfx.tune();
    });
    this.hum += dt;
    if (dt && this.hum > 0.19) { this.hum = 0; if (motor) this.ctx.sfx.motor(); if (siren) this.ctx.sfx.siren(); if (ring && Math.floor(this.t / 0.6) !== Math.floor((this.t - 0.2) / 0.6)) this.ctx.sfx.bell(); }
    if (!this.done && this.solved()) { this.done = 0.001; this.drag.selected = null; this.drag.item = null; this.ctx.sfx.good(); }
    if (this.done && dt) { this.done += dt; if (this.done > 0.9 && !this.sent) { this.sent = true; this.ctx.win(); } }
  }

  // ---------- Eingabe ----------
  private toggleAt(p: Pt): boolean {
    for (const e of this.board.edges) {
      const q = e.part; if (!q) continue;
      if (q.type === 'sel' && dist(p, this.board.selPos!) < 95) { this.sel = 1 - this.sel; this.ctx.sfx.click(); this.ctx.fx.sparks(this.board.selPos!.x, this.board.selPos!.y, 8); this.update(0); return true; }
      if (this.sw.has(q) && dist(p, q.pos) < 80) { this.sw.set(q, !this.sw.get(q)); this.ctx.sfx.click(); this.ctx.fx.sparks(q.pos.x, q.pos.y, 6); this.update(0); return true; }
    }
    return false;
  }
  down(p: Pt) {
    if (this.done) return false;
    const s = this.drag.selected;
    if (s) { const t = this.slots().find((x) => this.fits(s.kind, x) && dist(p, x.pos) < 90); if (t && this.occupant(t) !== s) { this.drag.selected = null; this.drop(s, t.pos); return true; } }
    if (this.toggleAt(p)) return true;
    if (this.drag.down(p)) return true;
    for (const e of this.board.edges) {
      const q = e.part; if (!q || dist(p, q.pos) > 80) continue;
      if (q.type === 'battery') this.ctx.sfx.popS(); else this.ctx.sfx.bump(0.6);
      this.ctx.fx.sparks(q.pos.x, q.pos.y, 6); return true;
    }
    this.ctx.fx.puff(p.x, p.y, 2); this.ctx.sfx.tap(); return true;
  }
  move(p: Pt) { this.drag.move(p); }
  up(p: Pt) { this.drag.up(p); }

  hint(): Gesture | null {
    if (this.done) return null;
    for (const s of this.slots()) {
      const o = this.occupant(s);
      if (o && (s.need !== 'link' || !INS.has(o.kind))) continue;
      const q = this.pieces.find((x) => !x.slot && this.fits(x.kind, s) && !INS.has(x.kind));
      if (q) return { kind: 'drag', path: [{ ...q.home }, { ...s.pos }] };
    }
    for (const s of this.slots()) if (s.need === 'switch') { const o = this.occupant(s); if (o && o.closed !== s.want) return { kind: 'tap', at: { ...s.pos } }; }
    const fixed = [...this.sw.keys()];
    const orGroup = fixed.filter((p) => p.or);
    for (const p of fixed) {
      if (p.or) continue;
      if (p.want !== undefined && this.sw.get(p) !== p.want) return { kind: 'tap', at: { ...p.pos } };
    }
    if (orGroup.length && !orGroup.some((p) => this.sw.get(p))) return { kind: 'tap', at: { ...orGroup[0].pos } };
    if (this.board.selPos && this.sel !== this.board.selWant) return { kind: 'tap', at: { ...this.board.selPos } };
    return null;
  }

  // ---------- Zeichnen ----------
  draw(g: G, v: View) {
    const th = THEMES[(this.level.n + this.level.tier * 2) % THEMES.length];
    bench(g, v, th.table, 'rgba(29,58,69,.08)');
    box(g, 60, 122, 1080, 508, 40, th.edge, 6); box(g, 74, 134, 1052, 484, 30, th.board, 0);
    g.fillStyle = 'rgba(255,255,255,.13)'; for (let x = 110; x < 1100; x += 45) for (let y = 165; y < 600; y += 45) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
    for (const [x, y] of [[100, 160], [1100, 160], [100, 584], [1100, 584]]) screw(g, x, y, 11);
    // Leiterbahnen
    const trace = (pts: Pt[]) => pts.flatMap((p) => [p.x, p.y]);
    for (const e of this.board.edges) if (!e.part) line(g, trace(e.pts), C.ink, 20);
    this.board.edges.forEach((e, i) => { if (!e.part) line(g, trace(e.pts), this.I[i] ? C.yellow : C.metal, 10); });
    for (let i = 0; i < this.board.edges.length; i++) { const e = this.board.edges[i]; if (!e.part) for (const q of [e.pts[0], e.pts[e.pts.length - 1]]) circle(g, q.x, q.y, 9, C.metal, 4); }
    // Bauteil-Plätze
    this.board.edges.forEach((e, i) => {
      const p = e.part; if (!p || p.type === 'sel') return;
      const a = e.pts[0], b = e.pts[1];
      const occ = p.need !== undefined ? this.occupant(p) : null;
      const shown = p.need !== undefined ? (occ && !(this.drag.item === occ && this.drag.active) ? occ.kind : null) : p.kind!;
      if (p.need === undefined) { line(g, [a.x, a.y, b.x, b.y], C.ink, 16); line(g, [a.x, a.y, b.x, b.y], this.I[i] ? C.yellow : C.metal, 7); }
      for (const q of [a, b]) { circle(g, q.x, q.y, 13, C.metal, 4); circle(g, q.x, q.y, 4, C.ink, 0); }
      const horiz = Math.abs(a.y - b.y) < 1;
      if (p.need !== undefined) this.socket(g, p, horiz, !!shown);
      if (shown) {
        const on = Math.min(1, Math.abs(this.I[i]));
        const s = occ?.pop ? 0.85 + 0.15 * pop(occ.pop / 0.4) : 1;
        const rot = isLink(shown) && !horiz ? Math.PI / 2 : 0;
        const wb = occ && this.wob?.p === occ ? Math.sin(this.wob.t * 30) * 0.18 * (1 - this.wob.t / 0.6) : 0;
        at(g, p.pos.x, p.pos.y, () => drawPart(g, shown, shown === 'battery' ? 0 : on, this.t, occ ? occ.closed : this.closedOf(p)), rot + wb, s);
      }
    });
    this.dots(g);
    // Ziele
    this.board.edges.forEach((e, i) => {
      const p = e.part; if (!p?.goal) return;
      const on = Math.abs(this.I[i]) > 0.15;
      if (p.goal === 'off') cat(g, p.pos.x + 112, p.pos.y + p.catDy!, this.t, on);
      else { if (on) glow(g, p.pos.x + 68, p.pos.y - 48, 36); star(g, p.pos.x + 68, p.pos.y - 48, on ? 23 + Math.sin(this.t * 7) * 2 : 18, on ? C.yellow : C.cream, 4); }
    });
    if (this.board.selPos) this.selector(g, this.board.selPos);
    // Ablage
    box(g, 50, 636, 1100, 146, 34, C.wood, 6); box(g, 64, 648, 1072, 122, 24, C.paper, 3);
    for (const q of this.pieces) {
      rr(g, q.home.x - 62, q.home.y - 54, 124, 108, 20); g.fillStyle = 'rgba(29,58,69,.09)'; g.fill();
    }
    const top = this.drag.active ? this.drag.item : null;
    for (const q of this.pieces) if (!q.slot && q !== top) this.tray(g, q, q.home);
    if (top) { const p = this.drag.posOf(top); g.fillStyle = 'rgba(29,58,69,.18)'; g.beginPath(); g.ellipse(p.x, p.y + 68, 50, 12, 0, 0, 7); g.fill(); at(g, p.x, p.y, () => drawPart(g, top.kind, 0, this.t), 0, 1.12); }
  }
  private tray(g: G, q: Piece, p: Pt) {
    const sel = this.drag.selected === q;
    if (sel) { glow(g, p.x, p.y, 90); circle(g, p.x, p.y, 62 + Math.sin(this.t * 8) * 4, null, 6, C.orange); }
    const wb = this.wob?.p === q ? Math.sin(this.wob.t * 30) * 0.2 * (1 - this.wob.t / 0.6) : 0;
    at(g, p.x, p.y, () => drawPart(g, q.kind, 0, this.t), wb, sel ? 0.98 : 0.86);
  }
  private socket(g: G, p: Part, horiz: boolean, full: boolean) {
    const want = this.drag.item ?? this.drag.selected;
    const hot = !!want && this.fits(want.kind, p) && this.occupant(p) !== want;
    if (full && !hot) return;
    const w = horiz || p.need !== 'link' ? 128 : 104, h = !horiz && p.need === 'link' ? 128 : 112;
    rr(g, p.pos.x - w / 2, p.pos.y - h / 2, w, h, 24);
    g.fillStyle = hot ? 'rgba(255,243,168,.75)' : 'rgba(255,244,220,.55)'; g.fill();
    g.setLineDash([16, 12]); g.lineDashOffset = -this.t * 20; g.lineWidth = hot ? 8 : 5; g.strokeStyle = C.ink; g.stroke(); g.setLineDash([]);
    if (!full) {
      g.save(); g.globalAlpha *= 0.28; const k: Kind = p.need === 'link' ? 'wire' : (p.need as Kind);
      at(g, p.pos.x, p.pos.y, () => drawPart(g, k, 0, 0), p.need === 'link' && !horiz ? Math.PI / 2 : 0, 0.85); g.restore();
    }
  }
  private selector(g: G, p: Pt) {
    circle(g, p.x, p.y, 48 + (this.done ? 0 : Math.sin(this.t * 4) * 3), C.wood, 6);
    const ends = this.board.edges.filter((e) => e.part?.type === 'sel').map((e) => e.pts[1]);
    const to = ends[this.sel], a = Math.atan2(to.y - p.y, to.x - p.x), len = dist(p, to);
    at(g, p.x, p.y, () => {
      line(g, [0, 0, len, 0], C.ink, 24); line(g, [0, 0, len, 0], C.green, 13);
      circle(g, len * 0.55, 0, 19, C.red, 5); circle(g, len * 0.55 - 5, -6, 5, C.white, 0);
    }, a);
    for (const q of ends) circle(g, q.x, q.y, 14, C.metal, 4);
    circle(g, p.x, p.y, 15, C.metal, 4);
  }
  /** Stromfluss: leuchtende Punkte wandern nur durch geschlossene Kreise. */
  private dots(g: G) {
    this.board.edges.forEach((e, i) => {
      const I = this.I[i]; if (!I) return;
      let len = 0; const seg = e.pts.slice(1).map((p, k) => { const l = dist(e.pts[k], p); len += l; return l; });
      const speed = 70 + 90 * Math.min(1, Math.abs(I)), off = (((this.phase * speed * Math.sign(I)) % 52) + 52) % 52;
      for (let d = off; d < len; d += 52) {
        let r = d, k = 0; while (k < seg.length - 1 && r > seg[k]) r -= seg[k++];
        const a = e.pts[k], b = e.pts[k + 1], f = r / (seg[k] || 1), x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f;
        if (e.part && dist({ x, y }, e.part.pos) < 58) continue;
        circle(g, x, y, 13, 'rgba(255,230,80,.45)', 0); circle(g, x, y, 6.5, '#fffbe0', 2);
      }
    });
  }
}
const INS = new Set<string>(['stick', 'duck', 'sock', 'eraser']);
const THEMES = [
  { table: '#f7d774', board: '#5cb377', edge: '#3a8a56' }, { table: '#e9c58f', board: '#3f9bd1', edge: '#26729f' },
  { table: '#bfe4f2', board: '#f0a355', edge: '#c96f1f' }, { table: '#f2b9c6', board: '#8d6cc2', edge: '#684a9b' },
  { table: '#c9e6c0', board: '#d96a55', edge: '#b23a26' }, { table: '#f6e2b0', board: '#4f8f9b', edge: '#2f6470' },
];

const world: World = {
  id: 'power', title: 'Strom', color: '#f7d774', dark: C.yellowD,
  icon(g, x, y, s, t) {
    at(g, x, y, () => {
      line(g, [-34, 30, -34, -16, 0, -16], C.ink, 13); line(g, [-34, 30, 34, 30, 34, -16, 0, -16], C.ink, 13);
      line(g, [-34, 30, -34, -16, 34, -16, 34, 30, -34, 30], C.metal, 6);
      const per = 228;
      for (let i = 0; i < 4; i++) { let d = (t * 60 + (i * per) / 4) % per; const p = d < 68 ? [-34 + d, -16] : d < 114 ? [34, -16 + d - 68] : d < 182 ? [34 - (d - 114), 30] : [-34, 30 - (d - 182)]; circle(g, p[0], p[1], 5, C.glow, 2); }
      at(g, -34, 8, () => drawPart(g, 'battery', 0, t), 0, 0.34);
      at(g, 2, -22, () => drawPart(g, 'bulb', 1, t), 0, 0.55);
    }, 0, s / 100);
  },
  levels: makeLevels('power', [18, 22, 20]),
  intro(l) {
    const b = build(l);
    if (b.selPos) return 'Stell den Hebel um! Die Katze soll weiterschlafen.';
    if (b.edges.some((e) => e.part?.goal === 'off')) return 'Mach die Sachen mit Stern an. Aber psst, die Katze will schlafen!';
    if (b.tray.some((k) => INS.has(k))) return 'Was lässt den Strom durch? Probier es aus!';
    if (l.id === 'power-1-1') return 'Schließ den Kreis, damit der Strom fließen kann. Zieh das Kabel in die Lücke.';
    if (b.tray.length === 0) return 'Tippe auf den Schalter, damit der Strom fließt.';
    return b.edges.some((e) => e.part?.kind === 'switch') ? 'Bau den Stromkreis fertig und drück den Schalter.' : 'Bau den Stromkreis fertig, dann geht es los.';
  },
  create: (l, ctx) => new Power(l, ctx),
};
export default world;
