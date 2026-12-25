/** Alle Klänge werden live erzeugt – keine Audiodateien, funktioniert offline. */
export class Sfx {
  enabled = true;
  private ac: AudioContext | null = null;
  private last: Record<string, number> = {};
  /** Muss aus einer echten Berührung heraus aufgerufen werden (iPadOS-Vorgabe). */
  unlock() {
    if (typeof window === 'undefined') return;
    try {
      const A = window.AudioContext || (window as any).webkitAudioContext;
      if (!this.ac && A) this.ac = new A();
      if (this.ac && this.ac.state !== 'running') void this.ac.resume();
    } catch { /* ohne Ton weiterspielen */ }
  }
  private gate(k: string, ms: number) { const n = Date.now(); if (n - (this.last[k] || 0) < ms) return false; this.last[k] = n; return true; }
  private tone(f: number, d = 0.12, type: OscillatorType = 'sine', v = 0.16, delay = 0, to = f) {
    const a = this.ac; if (!a || !this.enabled || a.state !== 'running') return;
    const t = a.currentTime + delay, o = a.createOscillator(), e = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
    e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(v, t + 0.012); e.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(e).connect(a.destination); o.start(t); o.stop(t + d + 0.02);
  }
  private noise(d: number, freq: number, v = 0.12) {
    const a = this.ac; if (!a || !this.enabled || a.state !== 'running') return;
    const b = a.createBuffer(1, Math.ceil(a.sampleRate * d), a.sampleRate), c = b.getChannelData(0);
    for (let i = 0; i < c.length; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / c.length);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), e = a.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; e.gain.value = v; s.connect(f).connect(e).connect(a.destination); s.start();
  }
  tap() { this.tone(520, 0.09, 'triangle', 0.18, 0, 700); }
  pick() { this.tone(380, 0.1, 'triangle', 0.18, 0, 620); }
  /** Teil rastet ein */
  snap() { this.tone(240, 0.07, 'square', 0.07); this.tone(660, 0.12, 'triangle', 0.18, 0.05); }
  /** Teil passt (noch) nicht – freundlich, nie strafend */
  nope() { this.tone(300, 0.14, 'sine', 0.13, 0, 230); }
  good() { this.tone(660, 0.12, 'triangle', 0.17); this.tone(880, 0.18, 'triangle', 0.17, 0.09); }
  win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, 0.24, 'triangle', 0.2, i * 0.12)); }
  bump(v = 0.5) { if (this.gate('bump', 60)) this.tone(150 + v * 90, 0.07, 'sine', Math.min(0.2, 0.05 + v * 0.14), 0, 90); }
  boing() { if (this.gate('boing', 90)) this.tone(180, 0.28, 'sine', 0.2, 0, 520); }
  bell() { if (this.gate('bell', 180)) { this.tone(1320, 0.8, 'sine', 0.2); this.tone(1980, 0.6, 'sine', 0.08); } }
  click() { this.tone(900, 0.03, 'square', 0.05); }
  power() { if (this.gate('power', 200)) this.tone(200, 0.35, 'sawtooth', 0.06, 0, 900); }
  splash() { if (this.gate('splash', 110)) this.noise(0.18, 900 + Math.random() * 700, 0.1); }
  whoosh() { if (this.gate('whoosh', 200)) this.noise(0.4, 500, 0.2); }
  rocket() { if (this.gate('rocket', 500)) { this.noise(1.3, 260, 0.4); this.tone(120, 1.2, 'sawtooth', 0.05, 0, 700); } }
  popS() { this.tone(700, 0.07, 'sine', 0.2, 0, 1500); }
  motor() { if (this.gate('motor', 160)) this.tone(95, 0.2, 'sawtooth', 0.035, 0, 110); }
  /** Tonleiter-Note, 0..n (z.B. für Fortschritt: jeder Treffer eine Note höher) */
  note(i: number) { const s = [0, 2, 4, 7, 9]; this.tone(392 * 2 ** ((s[i % 5] + 12 * Math.floor(i / 5)) / 12), 0.22, 'triangle', 0.18); }
}
export const sfx = new Sfx();
