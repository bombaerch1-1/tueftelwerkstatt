import { AABB, Body, Box, Chain, Circle, Contact, Polygon, RevoluteJoint, Vec2, World, type Fixture, type FixtureOpt } from 'planck';
import type { Mat, Sfx } from '../core/sfx';
import type { Fx } from '../core/fx';
import { PARTS, type Part } from './parts';
import { Fluid } from './fluid';
import { S, FLOOR, REACH } from './units';
export { S, FLOOR, REACH };

/** Pixel pro Meter */
export type Placed = [id: string, x: number, y: number];
export type Kind = 'ball' | 'balloon' | 'thing' | 'static';
export interface UD { it: Inst | null; kind: Kind; light: number; metal?: boolean; r: number; dead?: boolean; /** zuletzt im Wasser (s) */ wet?: number }

/** Klang beim Aufprall: das auffälligere Material gewinnt. */
const mat = (a: UD, b: UD): Mat => { const id = (u: UD) => u.it?.def.id ?? ''; for (const u of [a, b]) if (/rubber|ping|beach|balloon|duck/.test(id(u))) return 'rubber'; for (const u of [a, b]) if (/domino/.test(id(u))) return 'domino'; for (const u of [a, b]) if (u.metal || id(u) === 'weight') return 'metal'; return 'wood'; };
/** Ein aufgestelltes Bauteil. Ohne Simulation (Bauen) sind bodies leer und alles steht in Grundstellung. */
export class Inst {
  bodies: Body[] = []; on = false; done = false; n = 0; t = 0; a = 0; dx = 0; dy = 0; hidden = false; belt = 0; /** Füllstand 0..1 */ w = 0; /** Kontakt geschlossen */ closed = false;
  constructor(public def: Part, public x: number, public y: number) {}
  /** Lage von Körper i relativ zum Bauteil (für die Zeichnung). */
  pose(i: number, dx = 0, dy = 0) {
    const b = this.bodies[i]; if (!b) return { x: dx, y: dy, a: 0 };
    const p = b.getPosition(); return { x: p.x * S - this.x, y: p.y * S - this.y, a: b.getAngle() };
  }
}
export const inst = (p: Placed) => { const d = PARTS[p[0]]; if (!d) throw new Error('Unbekanntes Teil: ' + p[0]); return new Inst(d, p[1], p[2]); };
/** Dichte von Wasser: Holz (1) schwimmt tief, Ente und Gummiball höher, Stahl (4) und Bowlingkugel (3) sinken. */
export const WATER = 1.2;
/** Wasserfläche in einem Becken (Pixel): Mitte x, halbe Breite, Oberfläche, Grund */
export interface Pool { x: number; hw: number; top: number; bottom: number }
/** Kabel: Quelle, Verbraucher, Anschluss ('c' = Steueranschluss des Relais). Ein Kabel ist zweiadrig, Hin- und Rückleiter stecken darin. */
export type Wire = [from: Inst, to: Inst, port?: 'i' | 'c'];
const near = (a: Inst, b: Inst) => a !== b && Math.hypot(a.x - b.x, a.y - b.y) <= REACH;
/** Selbst gesteckte Kabel gelten; Teile ohne eigenes Kabel verbinden sich mit Quellen in der Nähe. Liegt ein Schalter in der Nähe, geht der Strom durch ihn. */
export function links(all: Inst[], own: Wire[] = [], cut: Wire[] = []): Wire[] {
  const out: Wire[] = [...own], busy = new Set(own.flatMap((w) => [w[0], w[1]]));
  for (const u of all) {
    if (!u.def.use || own.some((w) => w[1] === u)) continue; const src = all.filter((q) => q.def.src && near(q, u) && !(busy.has(q) && q.def.use)), gated = src.filter((q) => q.def.pass && q.def.use);
    if (u.def.pass) { for (const q of src) if (!q.def.pass) out.push([q, u, 'i']); if (u.def.ctl) for (const q of src) if (q.def.self || (q.def.pass && !q.def.ctl)) out.push([q, u, 'c']); }
    else for (const q of gated.length ? gated : src) out.push([q, u, 'i']);
  }
  return cut.length ? out.filter((w) => own.includes(w) || !cut.some((c) => c[0] === w[0] && c[1] === w[1] && (c[2] ?? 'i') === (w[2] ?? 'i'))) : out;
}
/** Wo die Buchsen sitzen: 'o' Ausgang (gelb), 'i' Eingang (grün), 'c' Steuereingang des Relais (blau). */
export type Port = 'o' | 'i' | 'c';
export const portsOf = (d: Part): Port[] => [...(d.src ? ['o' as const] : []), ...(d.use ? ['i' as const] : []), ...(d.ctl ? ['c' as const] : [])];
export const portAt = (i: { x: number; y: number; def: Part }, p: Port) => { const w = Math.min(i.def.w / 2 + 12, 82), y = i.y + (i.def.ctl ? (p === 'c' ? 26 : -22) : Math.min(12, i.def.h / 4)); return { x: i.x + (p === 'o' ? w : -w), y }; };

export class Sim {
  world = new World({ gravity: new Vec2(0, 20), allowSleep: true }); t = 0; dyn: { b: Body; u: UD }[] = []; wires: Wire[];
  private area = new WeakMap<Body, number>(); private ev: (() => void)[] = []; private quiet = 0; private acc = 0; /** Füllstand des Gefäßes, in das es gerade läuft: der Ton steigt mit */ fillK = 0; fluid = new Fluid(this);
  constructor(public parts: Inst[], public sfx?: Sfx, public fx?: Fx, wires?: Wire[], public width = 1200) {
    const g = this.world.createBody(); g.setUserData({ it: null, kind: 'static', light: 0, r: 0 } satisfies UD);
    g.createFixture({ shape: new Box(40, 1, new Vec2(15, FLOOR / S + 1), 0), friction: 0.5 });
    g.createFixture({ shape: new Box(1, 40, new Vec2(-1.2, 0), 0) }); g.createFixture({ shape: new Box(1, 40, new Vec2(width / S + 1.2, 0), 0) });
    for (const p of parts) p.def.build?.(this, p);
    this.wires = wires ?? links(parts);
    this.world.on('pre-solve', (c: Contact) => {
      const A = this.ud(c.getFixtureA()), B = this.ud(c.getFixtureB());
      if (A.it?.belt) c.setTangentSpeed(-A.it.belt); else if (B.it?.belt) c.setTangentSpeed(-B.it.belt);
    });
    this.world.on('begin-contact', (c: Contact) => {
      const fa = c.getFixtureA(), fb = c.getFixtureB(), A = this.ud(fa), B = this.ud(fb), va = fa.getBody().getLinearVelocity(), vb = fb.getBody().getLinearVelocity();
      const v = Math.hypot(va.x - vb.x, va.y - vb.y);
      if (v > 3) this.sfx?.bump(Math.min(1, v / 14), mat(A, B));
      if (A.it?.def.hit) this.ev.push(() => A.it!.def.hit!(this, A.it!, B, fb.getBody(), v));
      if (B.it?.def.hit) this.ev.push(() => B.it!.def.hit!(this, B.it!, A, fa.getBody(), v));
    });
  }
  private ud(f: Fixture) { return f.getBody().getUserData() as UD; }
  // --- Baukasten für Bauteile (Pixel, relativ zur Teilmitte) ---
  body(it: Inst, type: 'static' | 'dynamic' | 'kinematic', dx = 0, dy = 0, u: Partial<UD> = {}, a = 0) {
    const b = this.world.createBody({ type, position: new Vec2((it.x + dx) / S, (it.y + dy) / S), angle: a, angularDamping: 0.35, linearDamping: 0.02 });
    const ud: UD = { it, kind: type === 'static' ? 'static' : 'thing', light: 0.12, r: 20, ...u }; b.setUserData(ud); it.bodies.push(b);
    if (type === 'dynamic') this.dyn.push({ b, u: ud }); return b;
  }
  rect(b: Body, w: number, h: number, dx = 0, dy = 0, a = 0, o: Partial<FixtureOpt> = {}) { b.createFixture({ shape: new Box(w / 2 / S, h / 2 / S, new Vec2(dx / S, dy / S), a), friction: 0.5, density: 1, ...o }); return b; }
  round(b: Body, r: number, o: Partial<FixtureOpt> = {}, dx = 0, dy = 0) { b.createFixture({ shape: new Circle(new Vec2(dx / S, dy / S), r / S), friction: 0.5, density: 1, ...o }); return b; }
  poly(b: Body, pts: number[], o: Partial<FixtureOpt> = {}) { const v: Vec2[] = []; for (let i = 0; i < pts.length; i += 2) v.push(new Vec2(pts[i] / S, pts[i + 1] / S)); b.createFixture({ shape: new Polygon(v), friction: 0.5, density: 1, ...o }); return b; }
  chain(b: Body, pts: number[], o: Partial<FixtureOpt> = {}) { const v: Vec2[] = []; for (let i = 0; i < pts.length; i += 2) v.push(new Vec2(pts[i] / S, pts[i + 1] / S)); b.createFixture({ shape: new Chain(v, false), friction: 0.2, ...o }); return b; }
  pin(a: Body, b: Body, x: number, y: number, o: object = {}) { return this.world.createJoint(new RevoluteJoint(o, a, b, new Vec2(x / S, y / S)))!; }
  /** Bewegliche Dinge, deren Mitte im Rechteck um (cx,cy) liegt. */
  within(cx: number, cy: number, w: number, h: number) {
    return this.dyn.filter(({ b, u }) => { if (u.dead) return false; const p = b.getPosition(); return Math.abs(p.x * S - cx) < w / 2 && Math.abs(p.y * S - cy) < h / 2; });
  }
  kill(b: Body) { const i = this.dyn.findIndex((d) => d.b === b); if (i < 0) return; this.dyn[i].u.dead = true; this.dyn.splice(i, 1); this.world.destroyBody(b); }
  /** Volles Gefäß: was oben hineinläuft, läuft abwechselnd links und rechts über den Rand. */
  spill(it: Inst, x: number, hw: number, y: number) { const d = ++it.dx % 2 ? -1 : 1; /* rinnt außen am Rand hinunter; ist die Stelle besetzt, etwas tiefer ansetzen */ const X = x + d * (hw + 4); let Y = y + 4; for (let k = 0; k < 9 && this.fluid.p.some((q) => Math.abs(q.x - X) < 8 && Math.abs(q.y - Y) < 8); k++) Y += 8; this.fluid.add(X, Y, d * 0.35, 1.6); }
  finish(it: Inst) { if (!it.done) { it.done = true; it.t = 0; this.sfx?.good(); if (it.def.id === 'cat') this.sfx?.meow(); else if (it.def.id === 'fire') this.sfx?.hiss(); else if (it.def.id === 'robo') this.sfx?.beeps(); this.fx?.sparks(it.x, it.y, 14); } }
  /** Freie Sicht zwischen zwei Punkten? Feste Wände halten den Wind auf (die Teile a und b selbst zählen nicht). */
  clear(a: Inst, x: number, y: number, b?: Inst) {
    let ok = true; this.world.rayCast(new Vec2(a.x / S, a.y / S), new Vec2(x / S, y / S), (f) => { const u = this.ud(f); if (f.isSensor() || f.getBody().isDynamic() || u.it === a || (b && u.it === b) || /fan/.test(u.it?.def.id ?? '')) return -1; /* durch ein offenes Gebläse weht es hindurch */ ok = false; return 0; }); return ok;
  }
  /** Liegt der Punkt (Meter) im trockenen Inneren einer schwimmenden Wanne? */
  inHull(p: Vec2, not?: Body) { return this.parts.some((q) => { const h = q.def.hull, b = q.bodies[0]; if (!h || !b || b === not || q.on) return false; const l = b.getLocalPoint(p); return Math.abs(l.x * S) < h.w / 2 && Math.abs(l.y * S) < h.h / 2 + 12; }); }
  /** Gibt die verdrängte Fläche (px²) zurück. Auftrieb nach Archimedes: Kraft = Gewicht des verdrängten Wassers. Eine Wanne verdrängt mit ihrem ganzen Rumpf, bis Wasser über den Rand läuft. */
  float(w: Pool, tub?: Inst, only?: Body) {
    let any = 0; if (w.bottom - w.top < 6) return any;
    for (const { b, u } of this.dyn) {
      if (u.dead || (only && b !== only) || !b.isActive() || (tub && u.it === tub)) continue; const c = b.getPosition(); if (Math.abs(c.x * S - w.x) > w.hw || c.y * S > w.bottom + 10) continue;
      let y0 = 1e9, y1 = -1e9, A = 0; for (let f = b.getFixtureList(); f; f = f.getNext()) { const q = new AABB(); f.getShape().computeAABB(q, b.getTransform(), 0); y0 = Math.min(y0, q.lowerBound.y); y1 = Math.max(y1, q.upperBound.y); }
      const top = w.top / S, k = Math.min(1, (y1 - top) / (y1 - y0)); if (k <= 0) continue;
      const h = u.it?.def.hull; if (this.t - (u.wet ?? -9) > 0.4 && !tub) { const v = b.getLinearVelocity().y; if (v > 2.5) this.sfx?.splash(Math.min(1, (v / 14) * (0.5 + b.getMass() / 6))); } u.wet = this.t;
      if (h && !u.it!.on) { const rim = Math.max(b.getWorldPoint(new Vec2(-h.w / 2 / S, -h.h / 2 / S)).y, b.getWorldPoint(new Vec2(h.w / 2 / S, -h.h / 2 / S)).y); /* Wasser braucht Zeit zum Einlaufen: kurzes Eintauchen übersteht die Wanne */ u.it!.n = rim > top + 0.05 ? u.it!.n + 1 / 60 : 0; if (u.it!.n > 0.5) { u.it!.on = true; this.sfx?.glug(); } else A = (h.w * h.h * 0.9) / S / S; }
      else if (h || (!tub && this.inHull(c, b))) continue; /* vollgelaufene Wanne sinkt; was trocken in der Wanne liegt, hat keinen Auftrieb */
      if (!A) { A = this.area.get(b) ?? 0; if (!A) { for (let f = b.getFixtureList(); f; f = f.getNext()) { const m = { mass: 0, center: new Vec2(), I: 0 }; f.getMassData(m); A += f.getDensity() ? m.mass / f.getDensity() : 0; } this.area.set(b, A); } }
      any += A * k * S * S; b.applyForceToCenter(new Vec2(0, -WATER * A * k * 20), true); /* Gegenkraft: was in der Wanne schwimmt, lastet auf ihr */ tub?.bodies[0].applyForceToCenter(new Vec2(0, WATER * A * k * 20), true); const v = b.getLinearVelocity(); b.setLinearVelocity(new Vec2(v.x * (1 - 0.02 * k), v.y * (1 - 0.05 - 0.09 * k))); b.setAngularVelocity(b.getAngularVelocity() * (1 - 0.05 * k));
      if (u.it?.def.id === 'duck') b.applyTorque(-14 * k * (Math.sin(b.getAngle()) + (Math.cos(b.getAngle()) < -0.9 ? 0.4 : 0)), true); // Schwerpunkt unten: richtet sich auf
      if (h) b.applyTorque(-600 * k * Math.sin(b.getAngle()), true);
    }
    return any;
  }
  /** Dauergeräusche: Wasser nach Menge der bewegten Teilchen, Wind, Feuer, laufende Antriebe. */
  private hum(x: Sfx) {
    let n = 0; for (const d of this.fluid.p) if (Math.abs(d.vx) + Math.abs(d.vy) > 1.2) n++;
    if (n > 2) x.water(Math.min(1, 0.22 + Math.sqrt(n / 130) * 0.75), 0.92 + this.fillK * 0.3); this.fillK *= 0.9;
    let w = 0, f = 0, m = 0; for (const p of this.parts) { const i = p.def.id; if (/fan/.test(i) && p.on) w++; else if (i === 'fire' && p.a < 0.9) f = 1 - p.a; else if (p.belt || ((i === 'pump' || i === 'lift') && p.on)) m++; }
    if (w) x.wind(Math.min(1, 0.55 + w * 0.15)); if (f) x.fire(f * 0.7); if (m) x.motor(0.35);
  }
  turnOn(it: Inst) { if (!it.on) { it.on = true; this.sfx?.power(); this.fx?.sparks(it.x, it.y, 8); } }
  /** Feste Schrittweite, damit ein Bauwerk überall gleich abläuft. */
  update(dt: number) { this.acc = Math.min(this.acc + dt, 0.07); while (this.acc >= 1 / 60 - 1e-6) { this.acc -= 1 / 60; this.step(); } }
  step() {
    this.t += 1 / 60;
    // Ein Verbraucher läuft genau so lange, wie eine seiner Quellen Strom liefert.
    for (const p of this.parts) {
      const d = p.def; if (!d.use && !d.pass) continue; let inp = 0, live = false, ctl = false; for (const [q, u, k] of this.wires) if (u === p) { if (k === 'c') ctl ||= q.on; else { inp++; live ||= q.on; } }
      if (d.pass) { const c = d.pass(this, p, ctl); live = c && (inp ? live : !!d.self); } if (live) this.turnOn(p); else p.on = false;
    }
    for (const p of this.parts) { p.t += 1 / 60; p.def.step?.(this, p); }
    this.fluid.step(); if (this.sfx && Math.round(this.t * 60) % 5 === 0) this.hum(this.sfx);
    // Auftrieb auch in frei gestautem Wasser: Spiegel neben dem Körper messen
    if (this.fluid.p.length > 12) for (const { b, u } of this.dyn) {
      if (u.dead || !b.isActive()) continue; const q = new AABB(), a = new AABB(); let first = true; for (let f = b.getFixtureList(); f; f = f.getNext()) { f.getShape().computeAABB(q, b.getTransform(), 0); if (first) a.set(q); else a.combine(q); first = false; }
      const cx = ((a.lowerBound.x + a.upperBound.x) / 2) * S, hh = ((a.upperBound.y - a.lowerBound.y) / 2) * S, top = this.fluid.level(cx, a.upperBound.y * S - hh, ((a.upperBound.x - a.lowerBound.x) / 2) * S, hh); if (top !== null) this.float({ x: cx, hw: 1e4, top, bottom: FLOOR }, undefined, b);
    }
    this.world.step(1 / 60, 8, 4);
    const e = this.ev; this.ev = []; for (const f of e) f();
    let mv = this.fluid.p.length > 0;
    for (const d of this.dyn.slice()) {
      if (d.b.getPosition().y > 24) this.kill(d.b);
      else if (d.b.isAwake() && (d.b.getLinearVelocity().length() > 0.12 || Math.abs(d.b.getAngularVelocity()) > 0.25)) mv = true;
    }
    this.quiet = mv ? 0 : this.quiet + 1 / 60;
  }
  get goals() { return this.parts.filter((p) => p.def.goal); }
  get won() { const g = this.goals; return g.length > 0 && g.every((p) => p.done); }
  /** Alles steht still oder es dauert schon lange -> zurück zum Bauen. */
  get over() { return (this.quiet > 1.6 && this.t > 2.5) || this.t > 18; }
}
