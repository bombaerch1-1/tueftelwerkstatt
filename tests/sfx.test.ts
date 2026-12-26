import { describe, expect, it } from 'vitest';
import { LOOPS, SHOTS, SR, loudness, render, type Loop, type Shot } from '../src/core/synth';
const peak = (b: Float32Array) => b.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
describe('Klänge', () => {
  for (const k of Object.keys(SHOTS) as Shot[]) it(k, () => {
    const r = SHOTS[k] as { n?: number; loud: number; d: number };
    for (let v = 0; v < (r.n ?? 1); v++) {
      const b = render(k, v), n = b.length; expect(b.every(Number.isFinite)).toBe(true); expect(peak(b)).toBeLessThan(0.86);
      expect(Math.abs(b[0])).toBeLessThan(0.12); expect(Math.abs(b[n - 1])).toBeLessThan(0.002);
      const l = loudness(b); expect(l).toBeGreaterThan(r.loud * 0.75); expect(l).toBeLessThan(r.loud * 1.1);
      // am Ende ausgeklungen statt abgeschnitten
      expect(peak(b.slice(n - Math.floor(0.03 * SR), n - Math.floor(0.013 * SR)))).toBeLessThan(peak(b) * 0.2);
    }
  });
  for (const k of Object.keys(LOOPS) as Loop[]) it(`${k} läuft nahtlos`, () => {
    const b = render(k), n = b.length; expect(b.every(Number.isFinite)).toBe(true); expect(peak(b)).toBeLessThan(0.86);
    let d = 0; for (let i = 1; i < n; i++) d = Math.max(d, Math.abs(b[i] - b[i - 1])); expect(Math.abs(b[0] - b[n - 1])).toBeLessThanOrEqual(d);
    // keine Lücke und kein Loch an der Naht
    const w = Math.floor(0.3 * SR), rms = (i: number) => { let s = 0; for (let j = 0; j < w; j++) s += b[(i + j) % n] ** 2; return Math.sqrt(s / w); }, all = Array.from({ length: 12 }, (_, i) => rms(Math.floor((i * n) / 12))); expect(rms(n - Math.floor(w / 2))).toBeGreaterThan(Math.min(...all) * 0.7);
  });
});
