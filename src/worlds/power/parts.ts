// Gezeichnete Bauteile der Strom-Welt. Alles passt in ca. 120x120 um (0,0).
import type { G } from '../../core/types';
import { C, at, box, bulb, circle, glow, ink, line, poly, rr, star } from '../../core/art';

export type Device = 'bulb' | 'bell' | 'fan' | 'led' | 'radio' | 'siren' | 'carousel' | 'moon';
export type Conductor = 'wire' | 'spoon' | 'coin' | 'key' | 'clip';
export type Insulator = 'stick' | 'duck' | 'sock' | 'eraser';
export type Kind = Device | Conductor | Insulator | 'battery' | 'switch';
export const DEVICES: Device[] = ['bulb', 'bell', 'fan', 'led', 'radio', 'siren', 'carousel', 'moon'];
export const CONDUCTORS: Conductor[] = ['wire', 'spoon', 'coin', 'key', 'clip'];
export const INSULATORS: Insulator[] = ['stick', 'duck', 'sock', 'eraser'];
export const isDevice = (k: string): k is Device => (DEVICES as string[]).includes(k);
export const isConductor = (k: string) => (CONDUCTORS as string[]).includes(k);
export const isLink = (k: string) => isConductor(k) || (INSULATORS as string[]).includes(k);

function note(g: G, x: number, y: number, c: string) { circle(g, x, y, 9, c, 3); line(g, [x + 8, y, x + 8, y - 28, x + 20, y - 20], C.ink, 4); }

/** on: 0..1 Helligkeit/Leistung; t: Uhr; closed: Schalterstellung */
export function drawPart(g: G, k: Kind, on: number, t: number, closed = false) {
  const live = on > 0.1;
  switch (k) {
    case 'battery':
      box(g, -34, -52, 68, 104, 14, C.blue); box(g, -16, -66, 32, 16, 5, C.metal);
      box(g, -34, -52, 68, 30, 12, C.red);
      line(g, [-11, -37, 11, -37], C.white, 7); line(g, [0, -48, 0, -26], C.white, 7); line(g, [-11, 30, 11, 30], C.white, 7);
      poly(g, [6, -14, -14, 10, -1, 10, -6, 26, 14, 0, 1, 0], C.yellow, 3); break;
    case 'bulb':
      box(g, -36, 34, 72, 22, 8, C.wood); if (live) glow(g, 0, -10, 60 + 60 * on, '255,236,130', 0.5 + 0.4 * on);
      bulb(g, 0, -12, 42, live);
      if (live) for (let i = 0; i < 7; i++) { const a = -Math.PI + (i * Math.PI) / 6, r = 46 + Math.sin(t * 8 + i) * 4; line(g, [Math.cos(a) * r, -12 + Math.sin(a) * r, Math.cos(a) * (r + 8 + 12 * on), -12 + Math.sin(a) * (r + 8 + 12 * on)], C.orange, 6); }
      break;
    case 'bell': {
      const s = live ? Math.sin(t * 30) * 0.22 : 0;
      box(g, -34, 40, 68, 16, 7, C.wood);
      at(g, 0, -44, () => {
        circle(g, 0, 0, 9, C.metal, 4);
        g.beginPath(); g.moveTo(-46, 66); g.quadraticCurveTo(-34, 58, -32, 34); g.quadraticCurveTo(-28, 4, 0, 4); g.quadraticCurveTo(28, 4, 32, 34); g.quadraticCurveTo(34, 58, 46, 66); g.closePath(); ink(g, C.yellow);
        line(g, [-18, 18, -22, 46], 'rgba(255,255,255,.7)', 7); circle(g, -s * 50, 76, 11, C.redD, 4);
      }, s);
      if (live) for (const d of [-1, 1]) for (const r of [52, 66]) { g.beginPath(); g.arc(0, -6, r, d > 0 ? -0.45 : Math.PI - 0.45, d > 0 ? 0.45 : Math.PI + 0.45); ink(g, null, 5); }
      break;
    }
    case 'fan':
      poly(g, [-26, 54, -10, 4, 10, 4, 26, 54], C.green); box(g, -36, 46, 72, 12, 6, C.greenD);
      at(g, 0, -12, () => { for (let i = 0; i < 3; i++) at(g, 0, 0, () => { g.beginPath(); g.ellipse(0, -27, 16, 28, 0.25, 0, 7); ink(g, [C.red, C.yellow, C.blue][i]); }, (i * Math.PI * 2) / 3); }, live ? t * 14 * (0.4 + on) : 0.3);
      circle(g, 0, -12, 13, C.metal); if (live) { g.beginPath(); g.arc(0, -12, 56, t * 6, t * 6 + 1.6); ink(g, null, 4, 'rgba(255,255,255,.8)'); }
      break;
    case 'led': {
      g.beginPath(); g.moveTo(-60, -14); g.quadraticCurveTo(0, 42, 60, -14); ink(g, null, 7);
      const col = [C.red, C.yellow, C.green, C.blue, C.pink];
      for (let i = 0; i < 5; i++) {
        const x = -52 + i * 26, y = -10 + 24 * (1 - ((i - 2) / 2) ** 2), lit = live && Math.sin(t * 6 - i * 1.3) > -0.4;
        if (lit) glow(g, x, y + 20, 34, '255,240,170', 0.9);
        box(g, x - 6, y - 4, 12, 12, 3, C.dark, 3); g.beginPath(); g.ellipse(x, y + 22, 11, 16, 0, 0, 7); ink(g, col[i], 4);
        if (!live) { g.fillStyle = 'rgba(29,58,69,.25)'; g.fill(); } else circle(g, x - 3, y + 16, 3, C.white, 0);
      }
      break;
    }
    case 'radio': {
      const b = live ? 1 + Math.sin(t * 16) * 0.04 : 1;
      line(g, [30, -26, 52, -62], C.ink, 6); circle(g, 52, -62, 6, C.red, 3);
      at(g, 0, 16, () => {
        box(g, -54, -42, 108, 84, 16, C.orange); circle(g, -20, 2, 27, C.cream); for (const r of [17, 8]) circle(g, -20, 2, r * b, r > 10 ? C.metalD : C.dark, 3);
        box(g, 14, -26, 30, 22, 5, live ? C.glow : C.metal, 3); circle(g, 29, 18, 11, C.blue, 4);
      }, 0, b);
      if (live) for (let i = 0; i < 2; i++) { const q = (t * 0.8 + i * 0.5) % 1; g.save(); g.globalAlpha *= 1 - q; note(g, -40 + i * 30 + Math.sin(t * 4 + i) * 8, -30 - q * 40, i ? C.purple : C.green); g.restore(); }
      break;
    }
    case 'siren':
      box(g, -40, 18, 80, 36, 10, C.dark); for (const d of [-1, 0, 1]) line(g, [d * 18, 28, d * 18, 44], C.metal, 6);
      if (live) glow(g, 0, -8, 90, Math.sin(t * 9) > 0 ? '255,90,60' : '80,160,255', 0.8);
      g.beginPath(); g.moveTo(-32, 18); g.lineTo(-32, -10); g.arc(0, -10, 32, Math.PI, 0); g.lineTo(32, 18); g.closePath(); ink(g, live ? (Math.sin(t * 9) > 0 ? '#ff6b4a' : '#5ab8ff') : C.red);
      line(g, [-16, -18, -16, 4], 'rgba(255,255,255,.7)', 8);
      if (live) for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * 0.8; line(g, [Math.cos(a) * 46, -8 + Math.sin(a) * 46, Math.cos(a) * 64, -8 + Math.sin(a) * 64], C.redD, 7); }
      break;
    case 'carousel': {
      const a = live ? t * 3 * (0.4 + on) : 0;
      box(g, -52, 36, 104, 20, 8, C.purple); line(g, [0, 36, 0, -34], C.ink, 10);
      const horses = [0, 1, 2].map((i) => { const q = a + (i * Math.PI * 2) / 3; return { x: Math.cos(q) * 40, z: Math.sin(q), c: [C.red, C.yellow, C.green][i] }; }).sort((p, q) => p.z - q.z);
      for (const h of horses) { const y = 10 + h.z * 8 + (live ? Math.sin(t * 8 + h.x / 20) * 5 : 0); line(g, [h.x, -30, h.x, y], C.metalD, 4); g.beginPath(); g.ellipse(h.x, y, 15, 10, 0, 0, 7); ink(g, h.c, 3); circle(g, h.x + 12, y - 10, 7, h.c, 3); }
      poly(g, [-58, -28, 0, -62, 58, -28], C.pink); for (let i = -2; i <= 2; i++) circle(g, i * 23, -28, 9, i % 2 ? C.cream : C.yellow, 3);
      star(g, 0, -64, 10, C.yellow, 3); if (live) glow(g, 0, -20, 80, '255,200,230', 0.35);
      break;
    }
    case 'moon':
      box(g, -34, 38, 68, 18, 8, C.blueD); if (live) glow(g, 0, -10, 70 + 40 * on, '255,240,170', 0.85);
      g.beginPath(); g.arc(0, -10, 48, 0.9, Math.PI * 2 - 0.3); g.quadraticCurveTo(-4, -16, 29.8, 27.6); g.closePath(); ink(g, live ? '#ffe77a' : C.metal);
      if (live) { line(g, [-30, -12, -22, -7, -14, -12], C.ink, 4); for (const [x, y, i] of [[40, -34, 0], [48, 8, 2], [-52, -40, 4]]) star(g, x, y, 8 + Math.sin(t * 5 + i) * 3, C.white, 3); } else circle(g, -22, -10, 4, C.ink, 0);
      break;
    case 'switch': {
      box(g, -58, -20, 116, 54, 14, C.wood);
      circle(g, -38, 2, 10, C.metal, 4); circle(g, 38, 2, 10, C.metal, 4);
      const a = closed ? 0 : -0.75;
      at(g, -38, 2, () => { line(g, [0, 0, 80, 0], C.ink, 18); line(g, [0, 0, 80, 0], closed ? C.green : C.metal, 9); circle(g, 82, 0, 15, C.red, 4); circle(g, 78, -5, 4, C.white, 0); }, a);
      circle(g, -38, 2, 7, C.dark, 3); break;
    }
    case 'wire':
      line(g, [-52, 0, 52, 0], C.ink, 22); line(g, [-52, 0, 52, 0], C.red, 12); line(g, [-42, -3, 42, -3], 'rgba(255,255,255,.45)', 3);
      for (const d of [-1, 1]) box(g, d * 52 - 11, -13, 22, 26, 7, C.metal); break;
    case 'spoon':
      line(g, [-52, 0, 20, 0], C.ink, 20); line(g, [-52, 0, 20, 0], C.metal, 11);
      g.beginPath(); g.ellipse(34, 0, 28, 20, 0, 0, 7); ink(g, C.metal); g.beginPath(); g.ellipse(36, -3, 16, 9, 0, 0, 7); g.fillStyle = 'rgba(255,255,255,.6)'; g.fill(); break;
    case 'coin':
      line(g, [-52, 0, 52, 0], 'rgba(29,58,69,.25)', 4);
      circle(g, 0, 0, 42, C.yellow); circle(g, 0, 0, 30, null, 4, C.yellowD); star(g, 0, 0, 17, C.glow, 3); line(g, [-22, -22, -10, -30], C.white, 6); break;
    case 'key':
      line(g, [-10, 0, 52, 0], C.ink, 20); line(g, [-10, 0, 52, 0], C.metal, 11); line(g, [32, 4, 32, 22], C.ink, 12); line(g, [48, 4, 48, 18], C.ink, 12);
      circle(g, -30, 0, 27, C.metal); circle(g, -34, 0, 10, C.cream); break;
    case 'clip':
      for (const [w, c] of [[17, C.ink], [8, C.metal]] as const) { g.beginPath(); g.moveTo(22, -10); g.lineTo(-36, -10); g.arc(-36, 4, 14, -Math.PI / 2, Math.PI / 2, true); g.lineTo(38, 18); g.arc(38, -4, 22, Math.PI / 2, -Math.PI / 2, true); g.lineTo(-28, -26); g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.stroke(); }
      break;
    case 'stick':
      at(g, 0, 0, () => { line(g, [-54, 2, 54, -2], C.ink, 26); line(g, [-54, 2, 54, -2], C.woodD, 16); line(g, [-8, 0, 12, -24], C.ink, 14); line(g, [-8, 0, 12, -24], C.woodD, 6); line(g, [-36, 3, -14, 2], C.wood, 4); g.beginPath(); g.ellipse(17, -34, 15, 8, -0.8, 0, 7); ink(g, C.green, 3); }, -0.12); break;
    case 'duck':
      g.beginPath(); g.ellipse(-4, 14, 44, 30, 0, 0, 7); ink(g, C.yellow);
      circle(g, 20, -22, 26, C.yellow); poly(g, [42, -26, 62, -18, 42, -10], C.orange, 4); circle(g, 27, -28, 5, C.ink, 0);
      g.beginPath(); g.moveTo(-30, 8); g.quadraticCurveTo(-6, 36, 18, 10); ink(g, null, 5); break;
    case 'sock':
      g.beginPath(); g.moveTo(-18, -46); g.lineTo(22, -46); g.lineTo(22, 4); g.quadraticCurveTo(20, 22, 6, 32); g.lineTo(-24, 48); g.quadraticCurveTo(-52, 52, -48, 30); g.quadraticCurveTo(-44, 18, -18, 4); g.closePath(); ink(g, C.purple);
      box(g, -20, -52, 44, 18, 6, C.cream, 4); for (const y of [-22, -6]) line(g, [-16, y, 20, y], C.pink, 8); break;
    case 'eraser':
      at(g, 0, 0, () => { rr(g, -48, -24, 96, 48, 12); ink(g, C.pink); box(g, -10, -24, 40, 48, 4, C.blue); line(g, [-40, -12, -22, -12], 'rgba(255,255,255,.7)', 6); }, -0.2); break;
  }
}

/** Katze: schläft, solange der Wecker schweigt. */
export function cat(g: G, x: number, y: number, t: number, awake: boolean) {
  at(g, x, y, () => {
    const br = awake ? 0 : Math.sin(t * 2) * 2;
    g.beginPath(); g.ellipse(6, 18, 46, 24 + br, 0, 0, 7); ink(g, C.orange);
    line(g, [44, 24, 56, 10, 50, -4], C.orange, 10);
    const hy = awake ? -16 : 6;
    poly(g, [-42, hy - 14, -40, hy - 40, -22, hy - 22], C.orange, 4); poly(g, [-10, hy - 22, 8, hy - 40, 10, hy - 14], C.orange, 4);
    circle(g, -16, hy, 27, C.orange);
    for (const d of [-1, 1]) { const ex = -16 + d * 11; if (awake) { circle(g, ex, hy - 5, 7, C.white, 3); circle(g, ex, hy - 5, 3, C.ink, 0); } else line(g, [ex - 6, hy - 4, ex, hy, ex + 6, hy - 4], C.ink, 3.5); }
    poly(g, [-20, hy + 6, -12, hy + 6, -16, hy + 10], C.pink, 2.5);
    if (awake) circle(g, -16, hy + 17, 5, C.redD, 3);
    else for (let i = 0; i < 2; i++) { const q = (t * 0.6 + i * 0.5) % 1, zx = 14 + q * 24, zy = -20 - q * 34, s = 6 + q * 6; g.save(); g.globalAlpha *= 1 - q; line(g, [zx - s, zy - s, zx + s, zy - s, zx - s, zy + s, zx + s, zy + s], C.ink, 4); g.restore(); }
  });
}
