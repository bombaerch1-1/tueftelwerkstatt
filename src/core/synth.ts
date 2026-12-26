/**
 * Klang-Werkstatt: rechnet jeden Klang als Wellenform aus (reine Funktionen, keine Audiodateien, in Node prüfbar).
 * Bausteine: `ring` = ausklingende Eigenschwingung (Holz, Metall, Glas), `bubble` = Luftblase im Wasser, `air` = gefiltertes Rauschen,
 * `voice` = Ton mit Obertönen und Formanten (Hupe, Katze, Ente).
 */
export const SR = 44100;
const { PI, sin, exp, min, max, floor, abs, sqrt } = Math, TAU = PI * 2;
type Env = (u: number) => number;
const lerpPts = (p: number[], u: number) => { if (p.length < 2) return p[0]; const k = min(p.length - 1.001, max(0, u) * (p.length - 1)), i = floor(k); return p[i] + (p[i + 1] - p[i]) * (k - i); };
/** Weich an, weich aus (Anteile der Dauer). */
const hull = (a: number, r: number): Env => (u) => { const k = min(1, u / a, (1 - u) / r); return k <= 0 ? 0 : sin((k * PI) / 2) ** 2; };
export class Pad {
  b: Float32Array; n: number; private s: number;
  constructor(public d: number, seed = 1, private wrap = false) { this.n = Math.round(d * SR); this.b = new Float32Array(this.n); this.s = seed * 7919 + 13; }
  rnd() { this.s = (this.s * 1664525 + 1013904223) >>> 0; return this.s / 4294967296; }
  private put(i: number, v: number) { if (i < this.n) this.b[i] += v; else if (this.wrap) this.b[i % this.n] += v; }
  /** Eigenschwingung: Frequenz, Lautstärke, Abklingzeit (s bis 1/e); `to` = Tonhöhe am Ende relativ. */
  ring(t: number, f: number, a: number, dec: number, to = 1, att = 0.0015) {
    const i0 = floor(t * SR), n = floor(min(dec * 7, this.wrap ? this.d : this.d - t) * SR); let ph = 0;
    for (let i = 0; i < n; i++) { const s = i / SR; ph += (TAU * f * (1 + (to - 1) * (1 - exp(-s / dec)))) / SR; this.put(i0 + i, sin(ph) * a * exp(-s / dec) * min(1, s / att)); } return this;
  }
  /** Luftblase mit Radius r (mm): Tonhöhe und Dämpfung nach Minnaert, beim Aufsteigen wird sie höher. */
  bubble(t: number, r: number, a: number, rise = 0.1) {
    const m = r / 1000, f = 3 / m, d = 0.13 / m + 0.0072 * m ** -1.5, i0 = floor(t * SR), n = floor((6 / d) * SR); let ph = 0;
    for (let i = 0; i < n; i++) { const s = i / SR; ph += (TAU * f * (1 + rise * d * s)) / SR; this.put(i0 + i, sin(ph) * a * exp(-d * s) * min(1, s * f * 0.7)); } return this;
  }
  /** Rauschen durch ein Bandfilter: Mittenfrequenz als Stützpunkte über die Dauer, Güte q. */
  air(t: number, d: number, f: number[], a: number, env: Env, q = 0.8) {
    const i0 = floor(t * SR), n = floor(d * SR); let s1 = 0, s2 = 0, g = 0, h = 0;
    for (let i = -400; i < n; i++) { const u = max(0, i) / n; if (i % 16 === 0) { g = Math.tan(PI * min(0.4, lerpPts(f, u) / SR)); h = 1 / (1 + g / q + g * g); } const hi = (this.rnd() * 2 - 1 - (1 / q + g) * s1 - s2) * h, bp = g * hi + s1, lo = g * bp + s2; s1 = g * hi + bp; s2 = g * bp + lo; if (i >= 0) this.put(i0 + i, bp * a * env(u)); } return this;
  }
  /** Ton mit Obertönen; `spec(h, hz, u)` liefert die Stärke des h-ten Obertons. */
  voice(t: number, d: number, f: (u: number) => number, a: number, env: Env, spec: (h: number, hz: number, u: number) => number, H = 12) {
    const i0 = floor(t * SR), n = floor(d * SR); let ph = 0; const w = new Float32Array(H + 1);
    for (let i = 0; i < n; i++) { const u = i / n, hz = f(u); ph += (TAU * hz) / SR; if (i % 64 === 0) for (let h = 1; h <= H; h++) w[h] = h * hz < 9000 ? spec(h, h * hz, u) : 0; let v = 0; for (let h = 1; h <= H; h++) if (w[h]) v += w[h] * sin(ph * h); this.put(i0 + i, v * a * env(u)); } return this;
  }
  /** Marimba-Ton: runder Holzklang für alle Melodien. */
  mar(t: number, f: number, a = 1, dec = 0.22) { return this.ring(t, f, a, dec, 1, 0.003).ring(t, f * 3.93, a * 0.22, dec * 0.28).ring(t, f * 9.2, a * 0.05, dec * 0.1).air(t, 0.02, [1800], a * 0.25, (u) => 1 - u); }
  /** Glocke mit den Teiltönen einer echten kleinen Glocke. */
  chime(t: number, f: number, a = 1, dec = 0.7) { [[0.5, 0.16, 1], [1, 1, 1], [1.183, 0.3, 0.7], [1.506, 0.24, 0.6], [2, 0.5, 0.55], [2.51, 0.16, 0.35], [3.01, 0.18, 0.28], [4.17, 0.1, 0.18]].forEach(([k, g, l], i) => this.ring(t, f * k * (i % 2 ? 1.0009 : 1), a * g, dec * l)); return this; }
}
const formant = (hz: number, c: number, w: number) => exp(-(((hz - c) / w) ** 2));
const horn = (p: Pad, t: number, d: number, f: number, a = 1) => p.voice(t, d, () => f, a, hull(0.12, 0.2), (h, hz) => (1 / h) * (0.35 + formant(hz, 1100, 700)), 10);
const click = (p: Pad, t: number, a: number, k = 1) => p.air(t, 0.006, [3600 * k], a * 0.9, (u) => min(1, u * 9) * (1 - u) ** 2, 1.5).ring(t, 1650 * k, a * 0.4, 0.007).ring(t, 2700 * k, a * 0.3, 0.004).ring(t, 640 * k, a * 0.35, 0.012);
const knock = (p: Pad, t: number, f: number, a: number, dec: number) => p.ring(t, f, a, dec, 0.94).ring(t, f * 2.42, a * 0.55, dec * 0.55).ring(t, f * 4.1, a * 0.28, dec * 0.3).ring(t, f * 6.3, a * 0.1, dec * 0.18).air(t, 0.012, [f * 5], a * 0.35, (u) => (1 - u) ** 2);
type Rec = { d: number; loud: number; n?: number; make: (p: Pad, v: number) => void };
/** Einmal-Klänge. loud = Ziel-Lautheit (stärkste 60 ms, ohne Tiefbass, den kein Tablet wiedergibt), n = Zahl der Varianten. */
export const SHOTS = {
  tap: { d: 0.12, loud: 0.05, n: 3, make: (p, v) => { knock(p, 0, 560 + v * 24, 0.8, 0.02); } },
  pick: { d: 0.16, loud: 0.06, n: 3, make: (p, v) => { p.ring(0, 430 + v * 20, 0.9, 0.05, 1.7, 0.004).ring(0, 860 + v * 40, 0.2, 0.03, 1.7, 0.004); } },
  snap: { d: 0.26, loud: 0.11, n: 3, make: (p, v) => { click(p, 0, 0.7, 0.9 + v * 0.05); click(p, 0.048, 1, 1.1); knock(p, 0.05, 380 + v * 18, 0.9, 0.035); } },
  nope: { d: 0.42, loud: 0.07, make: (p) => { p.mar(0, 330, 0.8, 0.09).mar(0.13, 277, 0.8, 0.12); } },
  good: { d: 0.8, loud: 0.11, make: (p) => { p.mar(0, 659, 0.8, 0.16).mar(0.1, 988, 0.9, 0.24).ring(0.1, 1976, 0.16, 0.2); } },
  win: { d: 2.3, loud: 0.15, make: (p) => { [523, 659, 784, 1047].forEach((f, i) => p.mar(i * 0.12, f, 0.75, 0.22)); for (const f of [523, 659, 784, 1047, 1319]) p.mar(0.56, f, 0.5, 0.42).ring(0.56, f * 2, 0.07, 0.5); [2093, 2637, 3136, 2637, 3136, 4186].forEach((f, i) => p.ring(0.72 + i * 0.09, f, 0.13, 0.13)); } },
  wood: { d: 0.2, loud: 0.12, n: 4, make: (p, v) => { knock(p, 0, 310 + v * 37, 1, 0.034 + v * 0.003); } },
  domino: { d: 0.12, loud: 0.1, n: 4, make: (p, v) => { knock(p, 0, 760 + v * 70, 1, 0.016); } },
  metal: { d: 0.6, loud: 0.1, n: 3, make: (p, v) => { const f = 520 + v * 45; [[1, 1, 0.09], [2.76, 0.6, 0.12], [5.4, 0.3, 0.08], [8.9, 0.12, 0.04]].forEach(([k, a, d]) => p.ring(0, f * k, a, d)); p.air(0, 0.008, [3000], 0.4, (u) => 1 - u); } },
  rubber: { d: 0.2, loud: 0.1, n: 3, make: (p, v) => { p.ring(0, 330 + v * 26, 1, 0.032, 0.75, 0.003).ring(0, 690 + v * 45, 0.45, 0.02, 0.8, 0.003).air(0, 0.02, [700], 0.3, (u) => 1 - u); } },
  boing: { d: 0.62, loud: 0.1, n: 3, make: (p, v) => { const f = 262 + v * 16; p.voice(0, 0.6, (u) => f * (1 + 0.5 * u + 0.16 * sin(u * 0.6 * TAU * 15) * (1 - u)), 1, (u) => min(1, u * 60) * exp(-u * 4.2) * (1 - u), (h) => (h === 1 ? 0.5 : h % 2 ? 1 : 0.7) / h ** 1.1, 8).ring(0, 1150, 0.2, 0.02); } },
  bell: { d: 1.9, loud: 0.1, make: (p) => { p.chime(0, 1046, 1, 0.5); click(p, 0, 0.25, 1.2); } },
  alarm: { d: 1, loud: 0.1, make: (p) => { for (let i = 0; i < 14; i++) p.chime(i * 0.052, i % 2 ? 1480 : 1330, 0.6, 0.07); } },
  click: { d: 0.1, loud: 0.07, n: 3, make: (p, v) => { click(p, 0, 0.6, 1 + v * 0.05); click(p, 0.019, 1, 0.86 + v * 0.04); } },
  tick: { d: 0.9, loud: 0.07, make: (p) => { for (let i = 0; i < 4; i++) { click(p, i * 0.21, 1, i % 2 ? 0.72 : 0.95); p.ring(i * 0.21, i % 2 ? 1250 : 1650, 0.3, 0.018); } } },
  power: { d: 0.55, loud: 0.08, make: (p) => { click(p, 0, 0.7); p.voice(0.02, 0.5, (u) => 294 + 147 * min(1, u * 3), 0.7, (u) => min(1, u * 8) * (1 - u) ** 1.6, (h) => 1 / h ** 1.7, 7); for (let i = 0; i < 7; i++) p.air(0.02 + p.rnd() * 0.09, 0.004, [4200], 0.5 * p.rnd(), (u) => 1 - u); p.ring(0.17, 1764, 0.22, 0.12); } },
  drip: { d: 0.14, loud: 0.06, n: 6, make: (p, v) => { p.air(0, 0.004, [3500], 0.12, (u) => 1 - u).bubble(0.008, [2.6, 3.4, 2.1, 4.2, 3, 2.4][v], 1, 0.16); if (v % 2) p.bubble(0.05, 1.9, 0.4, 0.14); } },
  glug: { d: 0.75, loud: 0.1, n: 2, make: (p, v) => { [0, 0.11, 0.21, 0.35, 0.44].forEach((t, i) => p.ring(t, [300, 360, 330, 420, 480][(i + v) % 5], 1 - i * 0.12, 0.034, 1.55, 0.006).bubble(t + 0.02, 4 + p.rnd() * 3, 0.35)); } },
  splash: { d: 0.8, loud: 0.12, n: 3, make: (p) => { p.air(0, 0.3, [900, 2300, 1700, 1100], 1.1, (u) => min(1, u * 14) * (1 - u) ** 2.4, 0.6).ring(0, 300, 0.6, 0.045, 0.7, 0.004); for (let i = 0; i < 46; i++) { const k = p.rnd() ** 1.6; p.bubble(0.03 + k * 0.6, 1.3 + p.rnd() ** 2 * 6, (0.5 + p.rnd() * 0.5) * (1 - k) ** 1.2 * 0.55); } } },
  hiss: { d: 0.95, loud: 0.09, make: (p) => { p.air(0, 0.9, [3600, 3000, 2300, 1700], 1, (u) => min(1, u * 20) * (1 - u) ** 1.7, 0.7); for (let i = 0; i < 14; i++) p.bubble(p.rnd() * 0.5, 1.2 + p.rnd() * 2, 0.25); } },
  whoosh: { d: 0.5, loud: 0.09, n: 2, make: (p, v) => { p.air(0, 0.48, [350, 700, 1500 + v * 250, 900, 420], 1, (u) => sin(PI * u ** 0.8) ** 2, 1.4); } },
  brush: { d: 0.2, loud: 0.05, n: 4, make: (p, v) => { p.air(0, 0.19, [1500 + v * 200, 2300 + v * 150, 1700], 1, hull(0.35, 0.5), 0.9); } },
  saw: { d: 0.3, loud: 0.08, n: 2, make: (p, v) => { p.air(0, 0.28, v ? [1500, 1050] : [1150, 1700], 1, (u) => hull(0.12, 0.25)(u) * (0.35 + 0.65 * abs(sin(u * 0.28 * PI * 62))), 1.6); } },
  rocket: { d: 1.9, loud: 0.15, make: (p) => { const e: Env = (u) => min(1, u * 7) * (1 - u) ** 1.1; p.air(0, 1.85, [260, 480, 700, 900], 1.6, e, 0.8).air(0, 1.85, [1400, 2400, 3000], 0.3, e, 0.7); for (let i = 0; i < 90; i++) p.air(p.rnd() ** 1.3 * 1.5, 0.012, [500 + p.rnd() * 900], 0.8 * p.rnd(), (u) => (1 - u) ** 2); } },
  cannon: { d: 0.6, loud: 0.15, make: (p) => { p.ring(0, 210, 0.6, 0.07, 0.6, 0.002).ring(0, 430, 0.8, 0.045, 0.6, 0.002).air(0, 0.45, [1500, 600, 300], 1, (u) => min(1, u * 60) * (1 - u) ** 3.2, 0.7); } },
  popS: { d: 0.12, loud: 0.09, n: 3, make: (p, v) => { p.ring(0, 420 + v * 45, 1, 0.026, 2.3, 0.003).air(0, 0.005, [2400], 0.35, (u) => 1 - u); } },
  burst: { d: 0.25, loud: 0.12, make: (p) => { p.air(0, 0.09, [2600, 1300, 800], 1.3, (u) => min(1, u * 60) * (1 - u) ** 3, 0.6).ring(0, 340, 0.6, 0.02, 0.7); } },
  horn: { d: 0.62, loud: 0.11, make: (p) => { for (const f of [392, 494]) { horn(p, 0, 0.17, f); horn(p, 0.24, 0.36, f); } } },
  siren: { d: 1.25, loud: 0.09, make: (p) => { [440, 587, 440, 587].forEach((f, i) => horn(p, i * 0.3, 0.3, f)); } },
  whistle: { d: 1, loud: 0.09, make: (p) => { for (const f of [587, 740, 880]) p.voice(0, 0.95, (u) => f * (0.94 + 0.06 * min(1, u * 9)), 0.5, hull(0.09, 0.3), (h) => 1 / h ** 2.2, 4); p.air(0, 0.95, [2600], 0.35, hull(0.06, 0.35), 0.8); } },
  tune: { d: 1.5, loud: 0.11, make: (p) => { [523, 659, 784, 659, 880, 784].forEach((f, i) => p.mar(i * 0.17, f, 0.8, 0.16)); [262, 330, 392].forEach((f, i) => p.mar(i * 0.34, f, 0.5, 0.2)); } },
  beeps: { d: 0.62, loud: 0.07, make: (p) => { [880, 1175, 988, 1480].forEach((f, i) => p.voice(i * 0.13, 0.11, (u) => f * (1 + 0.05 * sin(u * 9)), 0.7, hull(0.15, 0.3), (h) => (h % 2 ? 1 : 0.15) / h ** 2, 5)); } },
  meow: { d: 0.75, loud: 0.11, make: (p) => { p.voice(0, 0.72, (u) => lerpPts([470, 640, 700, 660, 560, 430], u), 1, hull(0.16, 0.45), (h, hz, u) => { const o = sin(PI * min(1, u * 1.25)); return (formant(hz, 500 + o * 550, 330) + 0.65 * formant(hz, 2100 - 650 * max(0, u - 0.35), 480) + 0.12) / sqrt(h); }, 12); } },
  quack: { d: 0.3, loud: 0.1, n: 2, make: (p, v) => { p.voice(0, 0.27, (u) => lerpPts([760, 1180, 1240, 900], u) * (1 + v * 0.07), 1, hull(0.12, 0.4), (h, hz) => 1 / h ** 1.3 + 0.4 * formant(hz, 2600, 700), 7).air(0, 0.2, [3000], 0.12, hull(0.2, 0.6)); } },
  drill: { d: 0.9, loud: 0.09, make: (p) => { p.voice(0, 0.88, (u) => 190 + 130 * min(1, u * 4) - 60 * max(0, u - 0.8) * 5, 0.8, hull(0.08, 0.15), (h, hz) => (1 / h) * (0.3 + formant(hz, 1700, 900)), 16).air(0, 0.88, [2800], 0.35, hull(0.1, 0.15), 1.2); } },
  note: { d: 0.8, loud: 0.1, make: (p) => { p.mar(0, 523.25, 1, 0.2); } },
} satisfies Record<string, Rec>;
/** Dauerklänge: laufen nahtlos im Kreis. */
export const LOOPS = {
  // Fließendes Wasser = Hunderte kleiner Luftblasen pro Sekunde, dazu ein Hauch Rauschen vom Strahl
  water: { d: 4, loud: 0.07, make: (p) => {
    for (let i = 0; i < 2600; i++) { const r = 0.55 * 11 ** (p.rnd() ** 1.25); p.bubble(p.rnd() * p.d, r, (0.08 + 0.24 * p.rnd()) * r ** 0.3, 0.02 + 0.13 * p.rnd()); }
    for (let i = 0; i < 18; i++) p.ring((i + p.rnd() * 0.8) * (p.d / 18), 340 + p.rnd() * 300, 0.16 + p.rnd() * 0.2, 0.022, 1.45, 0.006);
    hum(p, [2000], 0.14, 0.6);
  } },
  wind: { d: 4, loud: 0.04, make: (p) => { hum(p, [420, 640, 480, 760, 560, 420], 1, 1.1); hum(p, [1500, 1900, 1500], 0.25, 0.8); } },
  fire: { d: 4, loud: 0.05, make: (p) => { hum(p, [420, 560, 420], 0.45, 0.8); for (let i = 0; i < 75; i++) { const t = p.rnd() * (p.d - 0.03), a = p.rnd() ** 2.2; p.air(t, 0.004 + p.rnd() * 0.012, [1200 + p.rnd() * 3000], 1.6 * a, (u) => (1 - u) ** 3, 1.4).ring(t, 500 + p.rnd() * 900, a * 0.4, 0.006); } } },
  // kleiner Elektromotor: Summen mit Kollektor-Obertönen
  motor: { d: 1, loud: 0.05, make: (p) => { cyc(p, 160, (h, hz) => (1 / h) * (0.25 + formant(hz, 900, 500)), 14, 0.7, (u) => 1 + 0.12 * sin(u * TAU * 8)); cyc(p, 321, (h) => 0.35 / h ** 1.5, 8, 0.5); } },
  // Verbrennungsmotor: weich pochende Zündungen
  engine: { d: 1.2, loud: 0.07, make: (p) => { for (let i = 0; i < 24; i++) { const t = i * 0.05, a = [1, 0.72, 0.88, 0.66][i % 4]; p.ring(t, 150, a * 0.45, 0.02, 0.8, 0.003).ring(t, 330 + (i % 4) * 11, a, 0.014, 0.85, 0.002).ring(t, 690, a * 0.4, 0.008).air(t, 0.03, [700, 400], a * 0.5, (u) => min(1, u * 9) * (1 - u) ** 2, 0.9); } } },
  // Dampfmaschine: vier Auspuffschläge, der erste betont
  steam: { d: 1.12, loud: 0.09, make: (p) => { for (let i = 0; i < 4; i++) { const a = i ? 0.7 : 1; p.air(i * 0.28, 0.21, [900, 1700, 1300, 800], a, (u) => min(1, u * 9) * (1 - u) ** 1.9, 0.8).ring(i * 0.28, 300, a * 0.35, 0.03, 0.8, 0.004); } } },
} satisfies Record<string, Rec>;
/** Nahtloses Rauschband: das Ende blendet in den Anfang über. */
function hum(p: Pad, f: number[], a: number, q: number) { const x = 0.25, k = x / (p.d + x); p.air(0, p.d + x - 0.001, f, a, (u) => (u < k ? sqrt(u / k) : u > 1 - k ? sqrt((1 - u) / k) : 1), q); }
/** Nahtloser Ton: ganze Zahl von Schwingungen. */
function cyc(p: Pad, f: number, spec: (h: number, hz: number) => number, H: number, a: number, am: Env = () => 1) { p.voice(0, p.d, () => Math.round(f * p.d) / p.d, a, am, (h, hz) => spec(h, hz), H); }
export type Shot = keyof typeof SHOTS; export type Loop = keyof typeof LOOPS;
/** Lautheit: stärkstes 60-ms-Fenster, Tiefen unter 300 Hz abgesenkt. */
export function loudness(b: Float32Array) { const w = floor(0.06 * SR), k = exp((-TAU * 300) / SR); let y = 0, x = 0, s = 0, m = 0; const q = new Float32Array(b.length); for (let i = 0; i < b.length; i++) { y = k * (y + b[i] - x); x = b[i]; q[i] = y * y; s += q[i] - (i >= w ? q[i - w] : 0); m = max(m, s); } return sqrt(m / w); }
/** Fertiger Klang: auf Ziel-Lautheit gebracht, Spitzen weich begrenzt, ohne Knacken am Ende. */
export function render(k: Shot | Loop, v = 0): Float32Array {
  const loop = k in LOOPS, r: Rec = loop ? LOOPS[k as Loop] : SHOTS[k as Shot], p = new Pad(r.d, v + 1 + k.length * 31, loop); r.make(p, v);
  const b = p.b, g = r.loud / (loudness(b) || 1), e = floor(0.012 * SR);
  for (let i = 0; i < b.length; i++) { let x = b[i] * g; const m = abs(x); if (m > 0.5) x = Math.sign(x) * (0.5 + 0.35 * Math.tanh((m - 0.5) / 0.35)); b[i] = loop ? x : x * min(1, (b.length - 1 - i) / e); } return b;
}
