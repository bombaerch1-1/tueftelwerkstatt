import { LOOPS, render, SHOTS, SR, type Loop, type Shot } from './synth';
/** Woraus etwas ist, hört man beim Aufprall. */
export type Mat = 'wood' | 'domino' | 'metal' | 'rubber';
type Run = { g: GainNode; s: AudioBufferSourceNode; at: number };
/** Alle Klänge werden live erzeugt – keine Audiodateien, funktioniert offline. Die Wellenformen kommen aus `synth.ts`. */
export class Sfx {
  enabled = true;
  private ac: AudioContext | null = null; private out: AudioNode | null = null;
  private last: Record<string, number> = {}; private bufs = new Map<string, AudioBuffer>(); private runs = new Map<Loop, Run>(); private busy = 0; private turn = 0;
  /** Muss aus einer echten Berührung heraus aufgerufen werden (iPadOS-Vorgabe). */
  unlock() {
    if (typeof window === 'undefined') return;
    try {
      const A = window.AudioContext || (window as any).webkitAudioContext;
      if (!this.ac && A) { const a: AudioContext = (this.ac = new A()), c = a.createDynamicsCompressor(), g = a.createGain(); c.threshold.value = -14; c.ratio.value = 5; c.attack.value = 0.003; c.release.value = 0.18; g.gain.value = 1.3; const w = a.createWaveShaper(); w.curve = Float32Array.from({ length: 1025 }, (_, i) => { const x = i / 512 - 1, m = Math.abs(x); return Math.sign(x) * (m < 0.6 ? m : 0.6 + 0.3 * Math.tanh((m - 0.6) / 0.3)); }); /* nie übersteuern, auch wenn vieles zugleich klingt */ g.connect(c).connect(w).connect(a.destination); this.out = g; this.warm(); }
      if (this.ac && this.ac.state !== 'running') void this.ac.resume();
    } catch { /* ohne Ton weiterspielen */ }
  }
  /** Klänge nach und nach vorbereiten, damit beim ersten Mal nichts stockt. */
  private warm() { const q: [Shot | Loop, number][] = [...Object.entries(SHOTS).flatMap(([k, r]) => Array.from({ length: (r as { n?: number }).n ?? 1 }, (_, v) => [k as Shot, v] as [Shot, number])), ...Object.keys(LOOPS).map((k) => [k as Loop, 0] as [Loop, number])]; const go = () => { const n = q.shift(); if (!n) return; this.buf(...n); setTimeout(go, 24); }; setTimeout(go, 60); }
  private buf(k: Shot | Loop, v: number) { const id = k + v; let b = this.bufs.get(id); if (!b) { const d = render(k, v); b = this.ac!.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); this.bufs.set(id, b); } return b; }
  private ready() { return !!this.ac && this.enabled && this.ac.state === 'running'; }
  private gate(k: string, ms: number) { const n = Date.now(); if (n - (this.last[k] || 0) < ms) return false; this.last[k] = n; return true; }
  private play(k: Shot, vol = 1, rate = 1, vary = 0.025) {
    if (!this.ready() || this.busy > 16) return; const a = this.ac!, n = (SHOTS[k] as { n?: number }).n ?? 1, s = a.createBufferSource(), g = a.createGain();
    s.buffer = this.buf(k, ++this.turn % n); s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * vary); g.gain.value = vol; s.connect(g).connect(this.out!); this.busy++; s.onended = () => { this.busy--; g.disconnect(); }; s.start();
  }
  /** Dauerklang: solange er immer wieder aufgerufen wird, läuft er weiter; bleibt der Aufruf aus, blendet er von selbst aus. */
  loop(k: Loop, vol = 1, rate = 1, hold = 0.3) {
    if (!this.ready()) return; const a = this.ac!, t = a.currentTime; let r = this.runs.get(k); if (r && t - r.at < 0.05) return;
    if (!r) { const s = a.createBufferSource(), g = a.createGain(); s.buffer = this.buf(k, 0); s.loop = true; g.gain.value = 0; s.connect(g).connect(this.out!); s.start(0, Math.random() * LOOPS[k].d); r = { s, g, at: 0 }; this.runs.set(k, r); }
    r.at = t; if (window.speechSynthesis?.speaking) vol *= 0.4; /* die Stimme geht vor */
    const p = r.g.gain; p.cancelScheduledValues(t); p.setTargetAtTime(Math.min(1.2, vol), t, 0.07); p.setTargetAtTime(0, t + hold, 0.1); r.s.playbackRate.setTargetAtTime(rate, t, 0.08);
  }
  tap() { this.play('tap'); }
  pick() { this.play('pick'); }
  /** Teil rastet ein */
  snap() { this.play('snap'); }
  /** Teil passt (noch) nicht – freundlich, nie strafend */
  nope() { if (this.gate('nope', 150)) this.play('nope', 1, 1, 0); }
  good() { if (this.gate('good', 80)) this.play('good', 1, 1, 0); }
  win() { this.play('win', 1, 1, 0); }
  bump(v = 0.5, m: Mat = 'wood') { if (this.gate('bump', 45)) this.play(m, 0.25 + 0.75 * Math.min(1, v), 1.06 - 0.12 * v, 0.05); }
  boing() { if (this.gate('boing', 90)) this.play('boing', 1, 1, 0.05); }
  bell() { if (this.gate('bell', 180)) this.play('bell', 1, 1, 0); }
  alarm() { if (this.gate('alarm', 800)) this.play('alarm', 1, 1, 0); }
  click() { if (this.gate('click', 30)) this.play('click'); }
  tick() { if (this.gate('tick', 800)) this.play('tick', 1, 1, 0); }
  power() { if (this.gate('power', 200)) this.play('power', 1, 1, 0); }
  /** Etwas platscht ins Wasser; v = Wucht */
  splash(v = 0.6) { if (this.gate('splash', 140)) this.play('splash', 0.35 + 0.65 * Math.min(1, v), 1.15 - 0.3 * Math.min(1, v), 0.06); }
  drip() { if (this.gate('drip', 70)) this.play('drip', 0.8, 1, 0.12); }
  glug() { if (this.gate('glug', 500)) this.play('glug'); }
  hiss() { this.play('hiss'); }
  whoosh() { if (this.gate('whoosh', 200)) this.play('whoosh', 1, 1, 0.06); }
  brush() { if (this.gate('brush', 110)) this.play('brush', 1, 1, 0.08); }
  saw() { if (this.gate('saw', 90)) this.play('saw', 1, 1, 0.04); }
  rocket() { if (this.gate('rocket', 1500)) this.play('rocket'); }
  cannon() { this.play('cannon'); }
  popS() { this.play('popS', 1, 1, 0.05); }
  burst() { this.play('burst', 1, 1, 0.05); }
  horn() { if (this.gate('horn', 600)) this.play('horn', 1, 1, 0); }
  siren() { if (this.gate('siren', 1200)) this.play('siren', 1, 1, 0); }
  whistle() { if (this.gate('whistle', 900)) this.play('whistle', 1, 1, 0); }
  tune() { if (this.gate('tune', 1100)) this.play('tune', 1, 1, 0); }
  beeps() { if (this.gate('beeps', 500)) this.play('beeps', 1, 1, 0); }
  meow() { if (this.gate('meow', 700)) this.play('meow', 1, 1, 0.05); }
  quack() { if (this.gate('quack', 200)) this.play('quack', 1, 1, 0.05); }
  drill() { if (this.gate('drill', 800)) this.play('drill', 1, 1, 0); }
  // Dauerklänge
  water(vol = 0.8, rate = 1) { this.loop('water', vol, rate); }
  wind(vol = 1, rate = 1, hold = 0.3) { this.loop('wind', vol, rate, hold); }
  motor(vol = 0.8, rate = 1, hold = 0.3) { this.loop('motor', vol, rate, hold); }
  engine(vol = 0.9, rate = 1, hold = 0.3) { this.loop('engine', vol, rate, hold); }
  steam(vol = 0.9, rate = 1, hold = 0.3) { this.loop('steam', vol, rate, hold); }
  fire(vol = 1) { this.loop('fire', vol); }
  /** Tonleiter-Note, 0..n (z.B. für Fortschritt: jeder Treffer eine Note höher) */
  note(i: number) { const s = [0, 2, 4, 7, 9]; this.play('note', 1, 0.749 * 2 ** ((s[i % 5] + 12 * Math.floor(i / 5)) / 12), 0); }
}
export const sfx = new Sfx();
