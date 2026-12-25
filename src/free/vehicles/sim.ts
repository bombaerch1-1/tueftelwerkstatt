import { Box, Chain, Circle, Polygon, RevoluteJoint, Vec2, WheelJoint, World, type Body, type Fixture } from 'planck';
import { clamp, lerp, rng } from '../../core/util';
import { drop, part, type Part } from './parts';
import type { Cell, Vehicle } from './model';

/** Einheiten: 1 m = 1 Zelle (90 Zeichen-Einheiten), y zeigt nach unten, Boden auf Höhe 0. */
export const THEMES = [
  { id: 'meadow', name: 'Blumenwiese', g: 10, drag: 0, grip: 0.95 },
  { id: 'desert', name: 'Wüste', g: 10, drag: 0, grip: 0.85 },
  { id: 'snow', name: 'Schneeland', g: 10, drag: 0, grip: 0.55 },
  { id: 'moon', name: 'Mond', g: 3.2, drag: 0, grip: 0.95 },
  { id: 'sea', name: 'Unterwasser', g: 4.5, drag: 0.45, grip: 0.9 },
  { id: 'city', name: 'Stadt', g: 10, drag: 0, grip: 1 },
] as const;
export const STEP = 1 / 60, LEN = 26;
export type Feature = 'start' | 'hills' | 'ramp' | 'bridge' | 'puddles' | 'seesaw' | 'crates' | 'pins' | 'bumps' | 'valley' | 'bounce' | 'mountain' | 'balls';
const CYCLE: Feature[] = ['hills', 'pins', 'ramp', 'puddles', 'crates', 'bridge', 'seesaw', 'bounce', 'valley', 'balls', 'bumps', 'mountain'];
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export interface Item { x: number; y: number; k: 'star' | 'gear'; got: number }
export interface Prop { b: Body; k: 'crate' | 'pin' | 'ball' | 'plank' | 'saw'; w: number; h: number; c: number; dead?: boolean; hit?: boolean }
export interface Chunk { i: number; f: Feature; items: Item[]; seed: number; props: Prop[]; ground: Body | null; pad: number; live: boolean }
export type Ev = { k: 'star' | 'gear' | 'splash' | 'land' | 'crash' | 'hop' | 'bounce' | 'rescue' | 'freed' | 'break' | 'dust'; x: number; y: number; v: number };

const CAT_G = 1, CAT_V = 2, CAT_P = 4, CAT_B = 8;
const wrap = (a: number) => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; };

export class Sim {
  world: World; chunks = new Map<number, Chunk>(); body!: Body; wheels: { b: Body; j: WheelJoint; i: number; p: Part; ax: number; ay: number }[] = [];
  go = 0; time = 0; events: Ev[] = []; /** Aktion: Restzeit in s */ act = 0; stars = 0; far = 0;
  grounded = false; wheelDown = false; mass = 1; private iner = 1; private hopT = 0; private stuck = 0; private stuckX = 0; private flip = 0; private slow = 0; private air = 0; private wet = false; private bounceT = 0;
  rescue: { t: number; x0: number; y0: number; a0: number; x1: number; y1: number; lift: number } | null = null;
  readonly cx: number; readonly cy: number; readonly halfW: number; readonly low: number; readonly th; private f: Record<string, number> = {}; vmax = 4.5; hasAct: boolean; chute = 0;
  constructor(public v: Vehicle, public theme: number, private seed = 'reise') {
    this.th = THEMES[theme]; this.world = new World({ gravity: new Vec2(0, this.th.g) });
    let x0 = 99, x1 = -99, y1 = -99, low = -99;
    for (const c of v) { x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x); y1 = Math.max(y1, c.y); const p = part(c.p); low = Math.max(low, c.y + (p.kind === 'wheel' ? drop(p) + p.r! : 0.5)); this.f[c.p] = (this.f[c.p] ?? 0) + 1; }
    this.cx = (x0 + x1) / 2; this.cy = y1 - 0.5; this.halfW = (x1 - x0) / 2 + 0.6; this.low = low - this.cy;
    this.hasAct = v.some((c) => part(c.p).act);
    for (const c of v) this.vmax += (part(c.p).pow ?? 0) * 0.8; this.vmax = Math.min(12, this.vmax); if (this.f.rocket) this.vmax += 1;
    this.stream(0); this.build(); this.keep();
    this.stuckX = this.x;
  }
  n(id: string) { return this.f[id] ?? 0; }
  get x() { return this.body.getPosition().x; } get y() { return this.body.getPosition().y; } get angle() { return this.body.getAngle(); } get vx() { return this.body.getLinearVelocity().x; }
  /** Auf dem Mond gibt es keine Luft: Segel, Propeller, Flügel, Ballon und Fallschirm haben dort nichts zum Abstützen. */
  wind(id: string) { return this.theme === 3 ? 0 : this.n(id); }
  /** Weltposition einer Zelle */
  at(cx: number, cy: number) { return this.body.getWorldPoint(new Vec2(cx - this.cx, cy - this.cy)); }

  // ---------- Fahrzeug ----------
  private build() {
    const y0 = -this.low - 0.12, b = (this.body = this.world.createBody({ type: 'dynamic', position: new Vec2(0, y0), linearDamping: this.th.drag, angularDamping: 0.6 }));
    const filt = { filterGroupIndex: -1, filterCategoryBits: CAT_V, filterMaskBits: CAT_G | CAT_P | CAT_B };
    for (const c of this.v) {
      const p = part(c.p), x = c.x - this.cx, y = c.y - this.cy; if (p.kind === 'wheel') { b.createFixture({ shape: new Circle(new Vec2(x, y), 0.15), density: 1.2, ...filt, filterMaskBits: 0 }); continue; }
      const V = (a: number, q: number) => new Vec2(x + a, y + q), h = 0.49;
      const s = p.shape === 'triR' ? new Polygon([V(-h, -h), V(h, h - 0.08), V(h, h), V(-h, h)]) : p.shape === 'triL' ? new Polygon([V(h, -h), V(h, h), V(-h, h), V(-h, h - 0.08)])
        : p.shape === 'circ' ? new Circle(V(0, 0), 0.48) : p.shape === 'small' ? new Box(0.3, 0.38, V(0, 0.1), 0) : p.shape === 'ski' ? new Polygon([V(-0.46, h - 0.1), V(-0.38, h), V(0.34, h), V(0.5, h - 0.35), V(-0.3, -0.4), V(0.3, -0.4)]) : new Polygon([V(-h + 0.08, -h), V(h - 0.08, -h), V(h, -h + 0.08), V(h, h - 0.08), V(h - 0.08, h), V(-h + 0.08, h), V(-h, h - 0.08), V(-h, -h + 0.08)]);
      b.createFixture({ shape: s, density: p.mass, friction: p.shape === 'ski' ? 0.03 : 0.3, restitution: p.id === 'cushion' ? 0.55 : 0.05, ...filt });
    }
    // tiefer Schwerpunkt = gutmütiges Fahrverhalten
    const md = { mass: 0, center: new Vec2(), I: 0 }; b.getMassData(md); const m = md.mass, c0 = md.center, ic = (md.I - m * (c0.x * c0.x + c0.y * c0.y)) * 1.3 + m * 0.15, c1 = new Vec2(c0.x * 0.6, c0.y + 0.35);
    b.setMassData({ mass: m, center: c1, I: ic + m * (c1.x * c1.x + c1.y * c1.y) }); this.iner = ic; this.mass = m;
    const ws = this.v.map((c, i) => ({ c, i, p: part(c.p) })).filter((q) => q.p.kind === 'wheel');
    for (const q of ws) this.mass += q.p.mass;
    for (const { c, i, p } of ws) {
      const ax = c.x - this.cx, ay = c.y - this.cy + drop(p), r = p.r!, pos = b.getWorldPoint(new Vec2(ax, ay)), w = this.world.createBody({ type: 'dynamic', position: pos, linearDamping: this.th.drag, angularDamping: 0.2 });
      const shape = p.poly === 'square' ? new Box(r * 0.88, r * 0.88) : p.poly === 'egg' ? new Polygon(Array.from({ length: 8 }, (_, k) => new Vec2(Math.cos(k * 0.785) * r * 1.13, Math.sin(k * 0.785) * r * 0.78))) : new Circle(r);
      w.createFixture({ shape, density: p.mass / (Math.PI * r * r), friction: p.grip, restitution: p.id === 'wflower' || p.id === 'wdonut' ? 0.3 : 0.05, ...filt });
      const up = this.v.find((k) => k.x === c.x && k.y === c.y - 1), soft = up && part(up.p).kind === 'spring';
      // Federweg aus der Last berechnen, damit leichte und schwere Fahrzeuge gleich gut stehen
      const sag = soft ? 0.17 : 0.05, k = (this.mass * this.th.g) / ws.length / sag, me = (p.mass * m) / (p.mass + m);
      const j = this.world.createJoint(new WheelJoint({ enableMotor: true, motorSpeed: 0, maxMotorTorque: 1, frequencyHz: Math.min(26, Math.sqrt(k / me) / 6.283), dampingRatio: soft ? 0.35 : 0.75 }, b, w, pos, new Vec2(0, 1)))!;
      this.wheels.push({ b: w, j, i, p, ax, ay });
    }
  }
  /** Federweg eines Rades in Zellen */
  offset(i: number) { const w = this.wheels.find((q) => q.i === i); if (!w) return { x: 0, y: 0 }; const l = this.body.getLocalPoint(w.b.getPosition()); return { x: clamp(l.x - w.ax, -0.3, 0.3), y: clamp(l.y - w.ay, -0.35, 0.35) }; }
  spin(i: number) { const w = this.wheels.find((q) => q.i === i); return w ? w.b.getAngle() - this.body.getAngle() : 0; }

  // ---------- Landschaft ----------
  chunk(i: number): Chunk {
    let c = this.chunks.get(i); if (c) return c;
    const r = rng(`${this.seed}-${this.theme}-${i}`), n = CYCLE.length, f: Feature = i === 0 ? 'start' : CYCLE[(((i - 1 + (i < 0 ? 1 : 0) + this.theme * 5) % n) + n) % n];
    c = { i, f, items: [], seed: r.next(), props: [], ground: null, pad: f === 'bounce' ? 11 : -1, live: false }; this.chunks.set(i, c);
    const row = (x0: number, n2: number, dx: number, y: (k: number) => number) => { for (let k = 0; k < n2; k++) { const x = i * LEN + x0 + k * dx; c!.items.push({ x, y: this.ground(x) - y(k), k: (k + i) % 4 === 3 ? 'gear' : 'star', got: 0 }); } };
    if (f === 'bounce') row(9, 5, 1.1, (k) => 3.6 + Math.sin((k / 4) * Math.PI) * 1.1); else if (f === 'ramp') row(12, 5, 1.5, (k) => 1.9 + Math.sin((k / 4) * Math.PI) * 0.7); else if (f === 'bridge') { row(7, 5, 2.8, (k) => 1.2 + (k % 2) * 0.35); for (const q of c.items) q.y = -1.2 - (q.y > 0 ? 0 : 0.2); } else if (f === 'start') row(5, 4, 2, () => 1.3); else row(6 + r.next() * 3, 5, 2.4, (k) => 1.2 + (k % 2) * 0.35);
    return c;
  }
  /** Höhe des Bodens bei x (y nach unten) */
  ground(x: number): number {
    const i = Math.floor(x / LEN), u = x - i * LEN, c = this.chunk(i), w = Math.sin((Math.PI * u) / LEN) ** 2, s = c.seed;
    switch (c.f) {
      case 'hills': return -w * (1.1 + Math.sin(u * 0.42 + s * 6) * 1.1 + Math.sin(u * 0.85 + s * 9) * 0.22);
      case 'ramp': return -1.8 * smooth(3.5, 12, u) * (1 - smooth(12.8, 18.4, u));
      case 'bridge': return 2.2 * smooth(5.4, 10.6, u) * (1 - smooth(15.4, 20.6, u));
      case 'puddles': return 0.42 * (smooth(4, 5.6, u) * (1 - smooth(8.4, 10, u)) + smooth(14, 15.6, u) * (1 - smooth(19.4, 21, u)));
      case 'bumps': return -0.13 * smooth(3, 5, u) * (1 - smooth(21, 23, u)) * (1 - Math.cos((u - 4) * 2.6));
      case 'valley': return 2.6 * w;
      case 'mountain': return -3.4 * w;
      default: return 0;
    }
  }
  /** Wasseroberfläche (oder null) */
  water(x: number): number | null { if (this.theme === 3 || this.theme === 4) return null; /* Mond: kein flüssiges Wasser; Unterwasser: überall Wasser */ const c = this.chunk(Math.floor(x / LEN)), u = x - c.i * LEN; return c.f === 'puddles' && ((u > 4.6 && u < 9.4) || (u > 14.6 && u < 20.4)) ? 0.16 : c.f === 'bridge' && u > 6.5 && u < 19.5 ? 1.25 : null; }
  slope(x: number, d = 0.9) { return Math.atan2(this.ground(x + d) - this.ground(x - d), 2 * d); }
  private stream(x: number) {
    const a = Math.floor((x - 24) / LEN), b = Math.floor((x + 32) / LEN);
    for (let i = a; i <= b; i++) { const c = this.chunk(i); if (!c.live) this.spawn(c, x); }
    for (const c of this.chunks.values()) if (c.live && (c.i < a - 1 || c.i > b + 1)) { c.live = false; for (const p of c.props) if (!p.dead) this.world.destroyBody(p.b); c.props = []; if (c.ground) this.world.destroyBody(c.ground); c.ground = null; for (const q of c.items) q.got = 0; }
  }
  private spawn(c: Chunk, vx: number) {
    c.live = true; const X = c.i * LEN, pts: Vec2[] = []; for (let u = 0; u <= LEN + 0.001; u += 0.4) pts.push(new Vec2(X + u, this.ground(X + Math.min(u, LEN - 1e-6))));
    const g = (c.ground = this.world.createBody()), ch = new Chain(pts, false); ch.setPrevVertex(new Vec2(X - 1, 0)); ch.setNextVertex(new Vec2(X + LEN + 1, 0));
    g.createFixture({ shape: ch, friction: this.th.grip, filterCategoryBits: CAT_G, filterMaskBits: CAT_V | CAT_P });
    const r = rng(`p${this.seed}${this.theme}${c.i}`);
    const prop = (k: Prop['k'], x: number, y: number, w: number, h: number, dens: number, circ = false) => {
      const b = this.world.createBody({ type: 'dynamic', position: new Vec2(X + x, y), angularDamping: circ ? 1.2 : 0.4, linearDamping: circ ? 0.3 : 0.1 });
      b.createFixture({ shape: circ ? new Circle(w / 2) : new Box(w / 2, h / 2), density: dens, friction: 0.5, restitution: circ ? 0.5 : 0.1, filterCategoryBits: CAT_P, filterMaskBits: CAT_G | CAT_V | CAT_P | CAT_B });
      const q: Prop = { b, k, w, h, c: r.int(0, 5) }; c.props.push(q); return q;
    };
    if (c.f === 'crates') { for (const [n, y] of [[3, 0], [2, 1], [1, 2]]) for (let k = 0; k < n; k++) prop('crate', 13 + (k - (n - 1) / 2) * 0.86, -0.42 - y * 0.84, 0.82, 0.82, 0.09); prop('crate', 18, -0.42, 0.82, 0.82, 0.09); prop('crate', 18, -1.26, 0.82, 0.82, 0.09); }
    if (c.f === 'pins' || c.f === 'start') { const n = c.f === 'start' ? 3 : 7; for (let k = 0; k < n; k++) prop('pin', (c.f === 'start' ? 16 : 8) + k * 1.5, -0.45, 0.36, 0.88, 0.12); }
    if (c.f === 'balls') for (let k = 0; k < 6; k++) { const d = 0.6 + r.next() * 0.6; prop('ball', 7 + k * 2.1, -d / 2, d, d, 0.05, true); }
    if (c.f === 'bridge') {
      const n = 16, x0 = 5, w = 1; let prev: Body = g;
      for (let k = 0; k < n; k++) {
        const b = this.world.createBody({ type: 'dynamic', position: new Vec2(X + x0 + w * (k + 0.5), 0.07), linearDamping: 0.6, angularDamping: 1.5 });
        b.createFixture({ shape: new Box(w / 2 + 0.03, 0.08), density: 9, friction: 0.9, filterCategoryBits: CAT_B, filterMaskBits: CAT_V | CAT_P });
        c.props.push({ b, k: 'plank', w: 1, h: 0.16, c: k % 2 }); this.world.createJoint(new RevoluteJoint({}, prev, b, new Vec2(X + x0 + w * k, 0.07))); prev = b;
      }
      this.world.createJoint(new RevoluteJoint({}, prev, g, new Vec2(X + x0 + n * w, 0.07)));
    }
    if (c.f === 'seesaw') {
      // liegt immer auf der Seite unten, von der das Fahrzeug kommt
      const L = 4.4, hy = 0.95, a = Math.asin((hy - 0.05) / L), side = vx < X + 13 ? -1 : 1, b = this.world.createBody({ type: 'dynamic', position: new Vec2(X + 13, -hy), angle: side * a, angularDamping: 1.5 });
      b.createFixture({ shape: new Box(L, 0.07), density: 0.5, friction: 1, filterCategoryBits: CAT_B, filterMaskBits: CAT_V | CAT_P });
      this.world.createJoint(new RevoluteJoint({ enableLimit: true, lowerAngle: -a, upperAngle: a, enableMotor: true, motorSpeed: 0, maxMotorTorque: 1.2 }, g, b, new Vec2(X + 13, -hy)));
      c.props.push({ b, k: 'saw', w: L * 2, h: 0.14, c: 0 });
    }
  }

  // ---------- Fahren ----------
  emit(k: Ev['k'], x: number, y: number, v = 1) { if (this.events.length < 40) this.events.push({ k, x, y, v }); }
  trigger() {
    if (this.rescue) return; this.act = this.n('rocket') || this.wind('balloon') ? 2.4 : 1.8;
    const b = this.body, v = b.getLinearVelocity();
    if (!this.hasAct || this.n('umbrella') || (this.theme === 3 && !this.n('rocket'))) { if (this.grounded) this.launch(v.x, -Math.sqrt(this.th.g * 2 * 1.1)); }
    if (this.wind('wings') && this.above() < 5) this.launch(v.x + 1, -Math.sqrt(this.th.g * 2 * 1.7));
    if (this.wind('sail')) this.launch(v.x + 3.5, Math.min(v.y, -1));
    if (this.wind('chute') && this.above() < 4) this.launch(v.x, -Math.sqrt(this.th.g * 2 * 2.4));
  }
  private launch(x: number, y: number) { for (const b of [this.body, ...this.wheels.map((w) => w.b)]) b.setLinearVelocity(new Vec2(x, y)); this.emit('hop', this.x, this.y + this.low); }
  above() { return this.ground(this.x) - (this.y + this.low); }
  private touching(b: Body) { for (let c = b.getContactList(); c; c = c.next) if (c.contact.isTouching() && c.other) return true; return false; }
  private each(fn: (p: Prop, dx: number, dy: number) => void) { for (const c of this.chunks.values()) if (c.live) for (const p of c.props) if (!p.dead && p.k !== 'plank' && p.k !== 'saw') { const q = p.b.getPosition(); fn(p, q.x - this.x, q.y - this.y); } }

  step() {
    const dt = STEP; this.time += dt; this.act = Math.max(0, this.act - dt);
    if (this.rescue) { this.rescueStep(dt); this.world.step(dt, 8, 3); return; }
    const b = this.body, M = this.mass, G = this.th.g, vel = b.getLinearVelocity(), pressed = this.go !== 0, dir = this.go || 1;
    this.stream(b.getPosition().x);
    const chassisDown = this.touching(b); this.wheelDown = this.wheels.some((w) => this.touching(w.b)); const was = this.grounded; this.grounded = chassisDown || this.wheelDown;
    if (!this.grounded) this.air += dt; else { if (!was && this.air > 0.25) this.emit('land', this.x, this.y + this.low, Math.min(3, this.air * 2)); this.air = 0; }
    // Motoren
    const vt = this.vmax * (this.go < 0 ? 0.65 : 1) * this.go, pow = (this.vmax - 4.5) / 8, wet = this.water(this.x) !== null && this.y + this.low > this.water(this.x)!;
    for (const w of this.wheels) { const r = w.p.r!; w.j.setMotorSpeed(pressed ? (vt * (wet ? 0.75 : 1)) / r : 0); w.j.setMaxMotorTorque(((M * G * r) / this.wheels.length) * (pressed ? 0.85 + pow * 0.5 : 0.12)); }
    const F = (x: number, y: number) => b.applyForceToCenter(new Vec2(x, y), true), ca = Math.cos(b.getAngle()), sa = Math.sin(b.getAngle()), v = vel.x;
    if (pressed && this.wind('prop') && v * dir < this.vmax + 3) F(M * 2.2 * Math.min(3, this.wind('prop')) * dir, 0);
    if (pressed && this.wind('sail') && v * dir < this.vmax + 1) F(M * 0.8 * dir, 0);
    if (this.act > 0 && this.n('rocket') && v < 17) F(M * 11 * ca, M * 11 * sa - M * G * 0.12);
    // Auftrieb
    const h = this.above(), nb = Math.min(3, this.wind('balloon'));
    if (nb) { F(0, -M * G * 0.13 * nb); if (this.act > 0 && h < 5 && vel.y > -3.2) F(0, -M * G * 1.5); else if (vel.y > 2.4) F(0, -M * G * 0.9); if (pressed && !this.grounded && v * dir < 4) F(M * 4 * dir, 0); }
    if (this.wind('wings') && h < 6) F(0, -M * G * clamp((v / 9) ** 2 * 0.5 * this.wind('wings'), 0, 0.7));
    this.chute = this.wind('chute') && !this.grounded && h > 0.8 && vel.y > 0.6 ? 0.4 : Math.max(0, this.chute - dt); if (this.chute > 0 && vel.y > 1.6) F(0, -M * G * 1.6);
    if (h > 9 && vel.y < 0) F(0, M * G * 1.5);
    // Balance: die Karosserie folgt sanft dem Hang
    const target = clamp(this.slope(this.x, Math.max(0.9, this.halfW * 0.8)), -0.65, 0.65) * (h < 2.5 ? 1 : 0.2), err = wrap(b.getAngle() - target);
    if (Math.abs(err) < 2) b.applyTorque(-(this.iner * 20 + M * G * 0.9) * err * (this.grounded ? 1 : 0.6) - this.iner * 7 * b.getAngularVelocity(), true);
    // Ohne Räder am Boden: lustiges Hüpfen
    this.hopT -= dt; if (pressed && chassisDown && !this.wheelDown && this.hopT <= 0) { this.hopT = this.n('ski') ? 0.7 : 0.5; const k = Math.sqrt(G / 10); this.launch(clamp(v + dir * 2.4, -4.6, Math.max(5.5, v)), -3.3 * k); b.setAngularVelocity(dir * 1.1); this.emit('hop', this.x, this.y + this.low); }
    // Schubhilfe: niemand bleibt am Hang hängen
    this.slow = pressed && v * dir < 1.5 ? Math.min(2.5, this.slow + dt) : Math.max(0, this.slow - dt * 2);
    if (this.slow > 0.35 && this.grounded) { const s = this.slope(this.x, 0.5), q = M * G * Math.min(1.3, (this.slow - 0.35) * 1.1); F(Math.cos(s) * q * dir, Math.sin(s) * q * dir - M * G * 0.1); }
    if (vel.length() > 20) b.setLinearVelocity(Vec2.mul(20 / vel.length(), vel));
    // Wasser
    if (wet) { if (!this.wet || (Math.abs(v) > 1.5 && this.time % 0.12 < dt)) this.emit('splash', this.x + (Math.random() - 0.5) * this.halfW, this.water(this.x)!, this.wet ? 0.5 : 1.5); F(-v * M * 0.35, 0); } this.wet = wet;
    // Trampolin
    this.bounceT -= dt; const c = this.chunk(Math.floor(this.x / LEN));
    if (c.pad > 0 && this.bounceT <= 0 && Math.abs(this.x - c.i * LEN - c.pad) < 1.3 && h < 0.35) { this.bounceT = 0.9; this.launch(v + dir * 0.8, -Math.sqrt(2 * G * 2.9)); this.emit('bounce', this.x, 0); }
    if (this.act > 0) this.actForces();
    this.collect(); this.world.step(dt, 8, 3); this.far = Math.max(this.far, Math.abs(this.x));
    this.each((p) => { if (!p.hit && p.b.getLinearVelocity().length() > 1.6) { p.hit = true; const q = p.b.getPosition(); this.emit('crash', q.x, q.y, p.k === 'ball' ? 0.4 : 1); } });
    // Rettung
    const pos = b.getPosition(); this.flip = Math.abs(wrap(b.getAngle())) > 1.5 && vel.length() < 2.5 ? this.flip + dt : 0;
    if (pressed || this.flip) { this.stuck += dt; if (Math.abs(pos.x - this.stuckX) > 0.5 || (h > 1.2 && this.act > 0)) { this.stuck = 0; this.stuckX = pos.x; } } else { this.stuck = 0; this.stuckX = pos.x; }
    if (this.flip > 1.6 || this.stuck > 2.2 || pos.y > this.ground(pos.x) + 2 || h > 40) this.startRescue();
  }
  private actForces() {
    const f = this.time;
    if (this.n('drill')) this.each((p, dx, dy) => { if (!p.dead && dx > 0 && dx < this.halfW + 1.1 && Math.abs(dy) < 2.4 && p.k !== 'ball') { const q = p.b.getPosition(); p.dead = true; this.emit('break', q.x, q.y, p.c); } });
    this.world.isLocked() || this.chunks.forEach((c) => { for (const p of c.props) if (p.dead && p.b.isActive()) p.b.setActive(false); });
    if (this.n('water')) this.each((p, dx, dy) => { if (dx > 0 && dx < 8 && Math.abs(dy) < 3.5) p.b.applyForceToCenter(new Vec2(p.b.getMass() * 16, -p.b.getMass() * 5), true); });
    if (this.n('shovel') && this.act > 1.4) this.each((p, dx, dy) => { if (dx > 0 && dx < this.halfW + 1.6 && Math.abs(dy) < 2) p.b.applyForceToCenter(new Vec2(p.b.getMass() * 30, -p.b.getMass() * 50), true); });
    if ((this.n('magnet') || this.n('crane')) && f) this.each((p, dx, dy) => { const d = Math.hypot(dx, dy); if (p.k === 'crate' && d < 6 && d > this.halfW + 0.7) p.b.applyForceToCenter(new Vec2((-dx / d) * p.b.getMass() * 14, -p.b.getMass() * 7), true); });
  }
  private collect() {
    const mag = this.n('magnet') ? (this.act > 0 ? 7 : 4) : 0, i = Math.floor(this.x / LEN);
    for (let k = i - 1; k <= i + 1; k++) for (const s of this.chunk(k).items) {
      if (s.got) continue; const dx = s.x - this.x, dy = s.y - this.y; if (Math.abs(dx) > this.halfW + 1 + mag || Math.abs(dy) > 7) continue;
      if (mag) { const d = Math.hypot(dx, dy); if (d < mag + this.halfW && d > 0.1) { s.x -= (dx / d) * 0.12; s.y -= (dy / d) * 0.12; } }
      const l = this.body.getLocalPoint(new Vec2(s.x, s.y));
      if (this.v.some((c) => (c.x - this.cx - l.x) ** 2 + (c.y - this.cy - l.y) ** 2 < 0.95)) { s.got = this.time; this.stars++; this.emit(s.k, s.x, s.y); }
    }
  }
  /** Oberkante von allem, was bei x liegt (Boden, Bretter, Kisten) */
  private top(x: number) { let y = this.ground(x); this.world.rayCast(new Vec2(x, y - 14), new Vec2(x, y + 0.2), (f: Fixture, p) => { if (f.getFilterCategoryBits() !== CAT_V && p.y < y) y = p.y; return 1; }); return y; }
  startRescue() {
    if (this.rescue) return; const dir = this.go || 1, p = this.body.getPosition(), x1 = p.x + dir * 3; let y = 99;
    for (let q = -this.halfW; q <= this.halfW + 0.01; q += this.halfW / 4) y = Math.min(y, this.top(x1 + q));
    this.rescue = { t: 0, x0: p.x, y0: p.y, a0: wrap(this.body.getAngle()), x1, y1: y - this.low - 0.15, lift: Math.min(p.y, y - this.low) - 2.6 };
    for (const b of [this.body, ...this.wheels.map((w) => w.b)]) { b.setLinearVelocity(new Vec2()); b.setAngularVelocity(0); b.setStatic(); b.setActive(false); }
    this.emit('rescue', p.x, p.y);
  }
  private rescueStep(dt: number) {
    const r = this.rescue!; r.t += dt; const a = smooth(0.7, 1.5, r.t), b = smooth(1.3, 2.1, r.t), c = smooth(2.1, 2.7, r.t);
    this.pose(lerp(r.x0, r.x1, b), lerp(lerp(r.y0, r.lift, a), r.y1, c), r.a0 * (1 - a));
    if (r.t >= 2.75) {
      this.rescue = null; this.pose(r.x1, r.y1, 0);
      for (const q of [this.body, ...this.wheels.map((w) => w.b)]) { q.setDynamic(); q.setActive(true); q.setLinearVelocity(new Vec2()); q.setAngularVelocity(0); q.setAwake(true); }
      this.remass(); this.flip = this.stuck = this.slow = 0; this.stuckX = r.x1; this.air = 0; this.emit('freed', r.x1, r.y1);
    }
  }
  private md: { mass: number; center: Vec2; I: number } | null = null;
  /** setStatic/setDynamic setzt die Masse zurück – tiefen Schwerpunkt wieder herstellen. */
  private remass() { if (this.md) this.body.setMassData({ mass: this.md.mass, center: this.md.center, I: this.md.I }); }
  keep() { const c = this.body.getLocalCenter(), m = this.body.getMass(); this.md = { mass: m, center: new Vec2(c.x, c.y), I: this.iner + m * (c.x * c.x + c.y * c.y) }; }
  /** Fahrzeug direkt hinstellen (Rettung, Tests) */
  pose(x: number, y: number, a: number) { this.body.setTransform(new Vec2(x, y), a); for (const w of this.wheels) w.b.setTransform(this.body.getWorldPoint(new Vec2(w.ax, w.ay)), w.b.getAngle()); }
}
export type { Cell };
