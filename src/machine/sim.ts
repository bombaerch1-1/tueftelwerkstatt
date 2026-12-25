import { AABB, Body, Box, Chain, Circle, Contact, Polygon, RevoluteJoint, Vec2, World, type Fixture, type FixtureOpt } from 'planck';
import type { Sfx } from '../core/sfx';
import type { Fx } from '../core/fx';
import { PARTS, type Part } from './parts';

/** Pixel pro Meter */
export const S = 40;
export const FLOOR = 655;
export type Placed = [id: string, x: number, y: number];
export type Kind = 'ball' | 'drop' | 'balloon' | 'thing' | 'static';
export interface UD { it: Inst | null; kind: Kind; light: number; metal?: boolean; r: number; dead?: boolean; /** Tropfen: Quelle und laufende Nummer, damit der Strahl zusammenhängend gezeichnet wird */ src?: Inst; q?: number }

/** Ein aufgestelltes Bauteil. Ohne Simulation (Bauen) sind bodies leer und alles steht in Grundstellung. */
export class Inst {
  bodies: Body[] = []; on = false; done = false; n = 0; t = 0; a = 0; dx = 0; dy = 0; hidden = false; belt = 0; /** Füllstand 0..1 */ w = 0;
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
export const REACH = 300;
export function links(all: Inst[]) {
  const out: [Inst, Inst][] = [];
  for (const u of all) if (u.def.use) for (const q of all) if (q.def.src && Math.hypot(u.x - q.x, u.y - q.y) <= REACH) out.push([q, u]);
  return out;
}

export class Sim {
  world = new World({ gravity: new Vec2(0, 20), allowSleep: true }); t = 0; dyn: { b: Body; u: UD }[] = []; wires: [Inst, Inst][];
  private area = new WeakMap<Body, number>(); private ev: (() => void)[] = []; private quiet = 0; private acc = 0; bubbles = 0;
  constructor(public parts: Inst[], public sfx?: Sfx, public fx?: Fx) {
    const g = this.world.createBody(); g.setUserData({ it: null, kind: 'static', light: 0, r: 0 } satisfies UD);
    g.createFixture({ shape: new Box(40, 1, new Vec2(15, FLOOR / S + 1), 0), friction: 0.5 });
    g.createFixture({ shape: new Box(1, 40, new Vec2(-1.2, 0), 0) }); g.createFixture({ shape: new Box(1, 40, new Vec2(31.2, 0), 0) });
    for (const p of parts) p.def.build?.(this, p);
    this.wires = links(parts);
    this.world.on('pre-solve', (c: Contact) => {
      const A = this.ud(c.getFixtureA()), B = this.ud(c.getFixtureB());
      if (A.it?.belt) c.setTangentSpeed(-A.it.belt); else if (B.it?.belt) c.setTangentSpeed(-B.it.belt);
    });
    this.world.on('begin-contact', (c: Contact) => {
      const fa = c.getFixtureA(), fb = c.getFixtureB(), A = this.ud(fa), B = this.ud(fb), va = fa.getBody().getLinearVelocity(), vb = fb.getBody().getLinearVelocity();
      const v = Math.hypot(va.x - vb.x, va.y - vb.y);
      if (v > 3 && A.kind !== 'drop' && B.kind !== 'drop') this.sfx?.bump(Math.min(1, v / 14));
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
  spill(it: Inst, x: number, hw: number, y: number) { const d = ++it.dx % 2 ? -1 : 1; this.drop(x + d * (hw + 12), y, d * 0.8, 0.5); }
  drop(x: number, y: number, vx = 0, vy = 2, src?: Inst) {
    if (this.dyn.length > 190) { const o = this.dyn.find((d) => d.u.kind === 'drop'); if (o) this.kill(o.b); else return; }
    const b = this.world.createBody({ type: 'dynamic', position: new Vec2(x / S, y / S), linearVelocity: new Vec2(vx, vy), fixedRotation: true });
    const u: UD = { it: null, kind: 'drop', light: 0.7, r: 9, src, q: src ? src.n++ : 0 }; b.setUserData(u); b.createFixture({ shape: new Circle(new Vec2(0, 0), 8 / S), density: 0.7, friction: 0, restitution: 0.12 }); this.dyn.push({ b, u });
  }
  finish(it: Inst) { if (!it.done) { it.done = true; it.t = 0; this.sfx?.good(); this.fx?.sparks(it.x, it.y, 14); } }
  /** Freie Sicht zwischen zwei Punkten? Feste Wände halten den Wind auf (die Teile a und b selbst zählen nicht). */
  clear(a: Inst, x: number, y: number, b?: Inst) {
    let ok = true; this.world.rayCast(new Vec2(a.x / S, a.y / S), new Vec2(x / S, y / S), (f) => { const u = this.ud(f); if (f.isSensor() || f.getBody().isDynamic() || u.it === a || (b && u.it === b) || /fan/.test(u.it?.def.id ?? '')) return -1; /* durch ein offenes Gebläse weht es hindurch */ ok = false; return 0; }); return ok;
  }
  /** Liegt der Punkt (Meter) im trockenen Inneren einer schwimmenden Wanne? */
  inHull(p: Vec2, not?: Body) { return this.parts.some((q) => { const h = q.def.hull, b = q.bodies[0]; if (!h || !b || b === not || q.on) return false; const l = b.getLocalPoint(p); return Math.abs(l.x * S) < h.w / 2 && Math.abs(l.y * S) < h.h / 2 + 12; }); }
  /** Auftrieb nach Archimedes: Kraft = Gewicht des verdrängten Wassers. Eine Wanne verdrängt mit ihrem ganzen Rumpf, bis Wasser über den Rand läuft. */
  float(w: Pool, tub?: Inst) {
    let any = false; if (w.bottom - w.top < 6) return any;
    for (const { b, u } of this.dyn) {
      if (u.kind === 'drop' || u.dead || !b.isActive() || (tub && u.it === tub)) continue; const c = b.getPosition(); if (Math.abs(c.x * S - w.x) > w.hw || c.y * S > w.bottom + 10) continue;
      let y0 = 1e9, y1 = -1e9, A = 0; for (let f = b.getFixtureList(); f; f = f.getNext()) { const q = new AABB(); f.getShape().computeAABB(q, b.getTransform(), 0); y0 = Math.min(y0, q.lowerBound.y); y1 = Math.max(y1, q.upperBound.y); }
      const top = w.top / S, k = Math.min(1, (y1 - top) / (y1 - y0)); if (k <= 0) continue;
      const h = u.it?.def.hull;
      if (h && !u.it!.on) { const rim = Math.max(b.getWorldPoint(new Vec2(-h.w / 2 / S, -h.h / 2 / S)).y, b.getWorldPoint(new Vec2(h.w / 2 / S, -h.h / 2 / S)).y); /* Wasser braucht Zeit zum Einlaufen: kurzes Eintauchen übersteht die Wanne */ u.it!.n = rim > top + 0.05 ? u.it!.n + 1 / 60 : 0; if (u.it!.n > 0.5) { u.it!.on = true; this.sfx?.splash(); } else A = (h.w * h.h * 0.9) / S / S; }
      else if (h || (!tub && this.inHull(c, b))) continue; /* vollgelaufene Wanne sinkt; was trocken in der Wanne liegt, hat keinen Auftrieb */
      if (!A) { A = this.area.get(b) ?? 0; if (!A) { for (let f = b.getFixtureList(); f; f = f.getNext()) { const m = { mass: 0, center: new Vec2(), I: 0 }; f.getMassData(m); A += f.getDensity() ? m.mass / f.getDensity() : 0; } this.area.set(b, A); } }
      any = true; b.applyForceToCenter(new Vec2(0, -WATER * A * k * 20), true); /* Gegenkraft: was in der Wanne schwimmt, lastet auf ihr */ tub?.bodies[0].applyForceToCenter(new Vec2(0, WATER * A * k * 20), true); const v = b.getLinearVelocity(); b.setLinearVelocity(new Vec2(v.x * (1 - 0.02 * k), v.y * (1 - 0.05 - 0.09 * k))); b.setAngularVelocity(b.getAngularVelocity() * (1 - 0.05 * k));
      if (u.it?.def.id === 'duck') b.applyTorque(-14 * k * (Math.sin(b.getAngle()) + (Math.cos(b.getAngle()) < -0.9 ? 0.4 : 0)), true); // Schwerpunkt unten: richtet sich auf
      if (h) b.applyTorque(-600 * k * Math.sin(b.getAngle()), true);
    }
    return any;
  }
  turnOn(it: Inst) { if (!it.on) { it.on = true; this.sfx?.power(); this.fx?.sparks(it.x, it.y, 8); } }
  /** Feste Schrittweite, damit ein Bauwerk überall gleich abläuft. */
  update(dt: number) { this.acc = Math.min(this.acc + dt, 0.07); while (this.acc >= 1 / 60 - 1e-6) { this.acc -= 1 / 60; this.step(); } }
  step() {
    this.t += 1 / 60;
    // Ein Verbraucher läuft genau so lange, wie eine seiner Quellen Strom liefert.
    for (const p of this.parts) if (p.def.use) { if (this.wires.some(([q, u]) => u === p && q.on)) this.turnOn(p); else p.on = false; }
    for (const p of this.parts) { p.t += 1 / 60; p.def.step?.(this, p); }
    this.world.step(1 / 60, 8, 4);
    const e = this.ev; this.ev = []; for (const f of e) f();
    let mv = false;
    for (const d of this.dyn.slice()) {
      const p = d.b.getPosition(); if (p.y > 24 || p.y < -14) { if (d.u.kind === 'drop' || p.y > 24) this.kill(d.b); }
      // Tropfen auf dem Boden versickern
      else if (d.u.kind === 'drop') { mv = true; if (p.y * S > FLOOR - 12) this.kill(d.b); }
      else if (d.b.isAwake() && (d.b.getLinearVelocity().length() > 0.12 || Math.abs(d.b.getAngularVelocity()) > 0.25)) mv = true;
    }
    this.quiet = mv ? 0 : this.quiet + 1 / 60;
  }
  get goals() { return this.parts.filter((p) => p.def.goal); }
  get won() { const g = this.goals; return g.length > 0 && g.every((p) => p.done); }
  /** Alles steht still oder es dauert schon lange -> zurück zum Bauen. */
  get over() { return (this.quiet > 1.6 && this.t > 2.5) || this.t > 18; }
}
