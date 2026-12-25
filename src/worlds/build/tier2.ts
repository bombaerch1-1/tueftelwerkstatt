import type { G } from '../../core/types';
import { C, at, box, circle, gear, ink, line, poly, rr, star } from '../../core/art';
import { GL, P, amp, beacon, beam, bolts, bubbles, bx, el, face, hl, jet, lamp, notes, osc, port, rod, rp, sh, spin, spoke, steam, sw, to, track, vents, wave, wh, wr, win, type Model } from './kit';
import { arch } from './tier1';

const wheels = (xs: number[], y: number, r: number, c: string, sp = 7) => xs.map((x) => P('Das Rad', (g, t) => wh(g, x, y, r, t * sp, c), { k: 'w' }));
const bump = (t: number) => [0, -Math.abs(Math.sin(t * 9)) * 5];
/** Hydraulikzylinder zwischen zwei Punkten. */
export const hyd = (g: G, x0: number, y0: number, x1: number, y1: number, w = 13) => { const mx = x0 + (x1 - x0) * 0.55, my = y0 + (y1 - y0) * 0.55; rod(g, [mx, my, x1, y1], C.metal, w * 0.5); rod(g, [x0, y0, mx, my], C.metalD, w); circle(g, x0, y0, w * 0.5, C.cream, 3.5); circle(g, x1, y1, w * 0.5, C.cream, 3.5); };
/** Lautsprecher-Membran. */
export const cone = (g: G, x: number, y: number, r: number, t: number, c: string) => { const k = 1 + (t ? Math.abs(Math.sin(t * 13)) * 0.12 : 0); circle(g, x, y, r, C.metalD); for (let i = 0; i < 8; i++) { const a = i * 0.7854 + 0.39; circle(g, x + Math.cos(a) * r * 0.88, y + Math.sin(a) * r * 0.88, r * 0.05, C.ink, 0); } circle(g, x, y, r * 0.77 * Math.min(1.06, k), C.dark); circle(g, x, y, r * 0.57 * k, '#1d3a45', 3); circle(g, x, y, r * 0.28 * k, c, 4.5); circle(g, x - r * 0.08, y - r * 0.1, r * 0.07, 'rgba(255,255,255,.7)', 0); };

export const T2: Model[] = [
  { name: 'das Radio', sc: 'table', snd: 'boing', mv: (t) => [0, -Math.abs(Math.sin(t * 6)) * 14, osc(t, 6, 0.03)], front: (g, t) => { notes(g, 860, 330, t, 160); notes(g, 330, 340, t + 0.12, -170); }, parts: [
    P('Der Griff', (g) => { for (const [c, w] of [[C.ink, 29], [C.metal, 19]] as const) { g.beginPath(); g.moveTo(430, 300); g.lineTo(430, 245); g.quadraticCurveTo(430, 215, 460, 215); g.lineTo(640, 215); g.quadraticCurveTo(670, 215, 670, 245); g.lineTo(670, 300); g.lineWidth = w; g.lineCap = 'round'; g.strokeStyle = c; g.stroke(); } hl(g, [465, 211, 635, 211], 4); }),
    P('Die Antenne', (g) => { rod(g, [765, 300, 860, 155], C.metal, 7); rod(g, [765, 300, 800, 246], C.metalD, 11); circle(g, 862, 152, 11, C.red); }, { mv: (t) => [0, 0, osc(t, 12, 0.05)], pv: [765, 300] }),
    P('Das Gehäuse', (g) => { bx(g, 330, 285, 540, 262, 40, C.red, 6); box(g, 352, 545, 60, 14, 4, C.dark); box(g, 788, 545, 60, 14, 4, C.dark); for (let i = 0; i < 3; i++) line(g, [625, 470 + i * 18, 705, 470 + i * 18], C.redD, 7); hl(g, [380, 298, 820, 298]); }),
    P('Die Skala', (g) => { box(g, 618, 318, 215, 70, 14, C.cream); for (let i = 0; i < 9; i++) line(g, [636 + i * 22, 330, 636 + i * 22, i % 2 ? 342 : 352], C.ink, 4); line(g, [735, 328, 735, 378], C.red, 7); }),
    P('Die Tasten', (g) => { for (const [x, c] of [[623, C.yellow], [673, C.green]] as const) bx(g, x, 405, 42, 42, 9, c); }),
    P('Der Lautsprecher', (g, t) => cone(g, 480, 420, 104, t, C.yellow)),
    P('Der Drehknopf', (g) => { circle(g, 780, 460, 48, C.yellow); for (let i = 0; i < 12; i++) { const a = i * 0.5236; line(g, [780 + Math.cos(a) * 38, 460 + Math.sin(a) * 38, 780 + Math.cos(a) * 45, 460 + Math.sin(a) * 45], C.yellowD, 5); } circle(g, 780, 460, 27, C.cream, 4); line(g, [780, 460, 780, 439], C.red, 8); }, { mv: (t) => [0, 0, osc(t, 3, 1)] })] },

  { name: 'die Ampel', sc: 'road', snd: 'click', parts: [
    P('Der Sockel', (g) => { bx(g, 530, 525, 140, 42, 12, C.metalD); bolts(g, 555, 546, 645, 546); }),
    P('Der Mast', (g) => { rod(g, [600, 160, 600, 530], C.metal, 24); }),
    P('Die linken Blenden', (g) => { for (const y of [205, 311, 417]) poly(g, [600 + -1 * 70, y - 40, 600 + -1 * 116, y - 26, 600 + -1 * 70, y + 26], C.dark); }),
    P('Die rechten Blenden', (g) => { for (const y of [205, 311, 417]) poly(g, [600 + 1 * 70, y - 40, 600 + 1 * 116, y - 26, 600 + 1 * 70, y + 26], C.dark); }),
    P('Der Kasten', (g) => { rp(g, [525, 140, 26, 675, 140, 26, 675, 482, 26, 525, 482, 26], C.dark, 6); hl(g, [540, 168, 540, 450]); for (const y of [205, 311, 417]) circle(g, 600, y, 47, C.ink, 0); }),
    ...([[205, C.red, C.redD, 0], [311, C.yellow, C.yellowD, 1], [417, C.green, C.greenD, 2]] as const).map(([y, c, d, i]) => P(['Das rote Licht', 'Das gelbe Licht', 'Das grüne Licht'][i], (g, t) => {
      const f = Math.floor(t / 0.55) % 4, on = t > 0 && (i === 0 ? f < 2 : i === 1 ? f === 1 || f === 3 : f === 2); if (on) { circle(g, 600, y, 88, 'rgba(255,243,168,.3)', 0); circle(g, 600, y, 66, 'rgba(255,243,168,.45)', 0); }
      circle(g, 600, y, 43, t > 0 && !on ? d : c); const w = on ? C.white : C.cream;
      if (i === 0) box(g, 577, y - 9, 46, 18, 5, w, 4); else if (i === 1) circle(g, 600, y, 15, w, 4); else poly(g, [600, y - 25, 623, y - 1, 609, y - 1, 609, y + 23, 591, y + 23, 591, y - 1, 577, y - 1], w, 4);
      g.beginPath(); g.arc(600, y + 3, 56, 3.5, 5.92); ink(g, null, 11);
    }))] },

  { name: 'den Bagger', sc: 'grass', snd: 'motor', front: (g, t) => { if (t % 1.57 > 0.7) jet(g, 990, 560, -60, -170, t, C.woodD, 9, 0.55, 8); }, parts: [
    P('Der Ausleger', (g) => { rp(g, [575, 400, 22, 560, 360, 18, 690, 195, 30, 800, 165, 20, 818, 200, 18, 725, 245, 34, 620, 405, 22], C.yellow); hl(g, [582, 362, 700, 212]); hyd(g, 640, 415, 718, 262); circle(g, 795, 185, 11, C.cream, 4); circle(g, 588, 382, 12, C.cream, 4); }, { mv: (t) => [0, 0, 0.1 * Math.sin(t * 4)], pv: [588, 382] }),
    P('Der Stiel', (g) => { rp(g, [772, 160, 14, 815, 160, 14, 922, 392, 14, 890, 408, 14, 780, 205, 10], C.yellow); hl(g, [795, 180, 885, 370]); hyd(g, 806, 156, 895, 330, 11); circle(g, 795, 185, 13, C.cream, 4); }, { on: 0, mv: (t) => [0, 0, 0.32 * (1 - Math.cos(t * 4)) / 2], pv: [795, 185] }),
    P('Die Schaufel', (g) => { rp(g, [885, 372, 12, 945, 385, 14, 985, 470, 34, 955, 520, 20, 868, 500, 6, 890, 450, 10], C.metalD); for (let i = 0; i < 3; i++) poly(g, [868 + i * 30, 496 + i * 8, 894 + i * 30, 503 + i * 8, 872 + i * 28, 532 + i * 8], C.cream, 4); hl(g, [935, 402, 962, 465]); circle(g, 905, 393, 11, C.cream, 4); }, { on: 1, mv: (t) => [0, 0, 0.7 * sw(t, 4)], pv: [905, 393] }),
    P('Die Raupenkette', (g, t) => track(g, 265, 470, 400, 98, t * 0.4, 5)),
    P('Der Drehkranz', (g) => { bx(g, 385, 440, 160, 38, 8, C.metalD); bolts(g, 410, 462, 520, 462); }),
    P('Das Gegengewicht', (g) => { rp(g, [232, 345, 18, 290, 338, 8, 290, 446, 8, 232, 436, 18], C.dark); hl(g, [250, 358, 274, 355]); }),
    P('Der Motor', (g, t) => { if (t) steam(g, 320, 290, t, -60, 100, 0.8, '131,153,165'); rod(g, [320, 332, 320, 296], C.metalD, 13); rp(g, [272, 330, 14, 446, 330, 6, 446, 450, 6, 272, 450, 14], C.yellow); sh(g, [276, 418, 442, 418, 442, 446, 276, 446]); vents(g, 300, 366, 100, 3); hl(g, [290, 343, 425, 343]); }),
    P('Das Führerhaus', (g) => { rp(g, [436, 450, 8, 436, 330, 6, 446, 212, 22, 582, 212, 22, 608, 330, 10, 608, 450, 14], C.yellow); win(g, [460, 236, 10, 568, 236, 10, 588, 345, 8, 456, 345, 8]); sh(g, [440, 418, 604, 418, 604, 446, 440, 446]); box(g, 556, 366, 34, 12, 5, C.metal, 4); line(g, [532, 356, 532, 442], C.yellowD, 5); })] },

  { name: 'das U-Boot', sc: 'under', go: [220, 0], mv: (t) => [0, osc(t, 2, 20) + 10 * amp(t), osc(t, 2, 0.05)], snd: 'splash', front: (g, t) => { bubbles(g, 280, 400, t, 8, 260, 40); bubbles(g, 560, 160, t + 0.3, 4, 60, 20); }, parts: [
    P('Das Sehrohr', (g) => { rod(g, [560, 270, 560, 175, 620, 175], C.metal, 16); circle(g, 628, 175, 17, C.sky); circle(g, 560, 175, 13, C.yellow, 4); }, { mv: (t) => [0, -14 * sw(t, 3), 0] }),
    P('Der Turm', (g) => { rp(g, [500, 345, 6, 515, 245, 24, 680, 245, 24, 705, 345, 6], C.red); hl(g, [535, 259, 660, 259]); port(g, 605, 298, 22); }),
    P('Die Schraube', (g, t) => { rod(g, [255, 420, 330, 420], C.metal, 12); const k = t ? Math.cos(t * 18) : 1; for (const d of [-1, 1]) at(g, 262, 420, () => { g.beginPath(); g.moveTo(-8, 0); g.quadraticCurveTo(-34, -52, -4, -82); g.quadraticCurveTo(30, -58, 8, 0); g.closePath(); ink(g, C.metal); }, 0, 1, d * k); circle(g, 260, 420, 15, C.red); }),
    P('Die Heckflossen', (g) => { poly(g, [330, 385, 296, 306, 358, 306, 430, 375], C.red); poly(g, [330, 455, 296, 534, 358, 534, 430, 465], C.red); hl(g, [318, 320, 350, 320]); }),
    P('Das Heck', (g) => { g.beginPath(); g.moveTo(320, 420); g.quadraticCurveTo(362, 338, 464, 326); g.lineTo(464, 514); g.quadraticCurveTo(362, 502, 320, 420); g.closePath(); ink(g, C.orange, 6); hl(g, [385, 362, 440, 344]); sh(g, [390, 478, 460, 478, 460, 508, 440, 506]); bolts(g, 430, 380, 430, 460); }),
    P('Der Bug', (g, t) => { if (t) beam(g, [900, 405, 900, 445, 1190, 520, 1190, 330], 0.4); g.beginPath(); g.moveTo(796, 326); g.quadraticCurveTo(902, 338, 914, 420); g.quadraticCurveTo(902, 502, 796, 514); g.closePath(); ink(g, C.orange, 6); hl(g, [818, 346, 866, 366]); sh(g, [800, 478, 872, 478, 830, 506, 800, 508]); bolts(g, 830, 380, 830, 460); lamp(g, 896, 425, 19, t > 0, C.cream); }),
    P('Der Rumpf', (g) => { bx(g, 450, 320, 362, 200, 14, C.yellow, 6); hl(g, [480, 338, 780, 338], 9); }),
    P('Die Bullaugen', (g) => { for (const x of [530, 632, 734]) port(g, x, 418, 38, C.sky, C.red); })] },

  { name: 'das Fahrrad', sc: 'road', go: [380, 0], mv: (t) => [0, -Math.abs(Math.sin(t * 6)) * 5, osc(t, 6, 0.008)], snd: 'bell', parts: [
    ...[400, 800].map((x) => P('Das Rad', (g, t) => spoke(g, x, 450, 108, t * 4, 12, C.metal, 11, 2.5), { k: 'w' })),
    P('Der Rahmen', (g) => { rod(g, [400, 450, 500, 300, 555, 470, 400, 450], C.red, 12); rod(g, [500, 300, 735, 285, 555, 470], C.red, 14); circle(g, 400, 450, 13, C.yellow, 4); }),
    P('Die Gabel', (g) => { rod(g, [724, 238, 740, 300, 800, 450], C.blue, 15); circle(g, 800, 450, 13, C.yellow, 4); }),
    P('Der Sattel', (g) => { rod(g, [502, 310, 484, 245], C.metal, 10); g.beginPath(); g.moveTo(420, 225); g.quadraticCurveTo(425, 205, 460, 212); g.lineTo(555, 222); g.quadraticCurveTo(565, 236, 545, 240); g.quadraticCurveTo(490, 240, 470, 256); g.quadraticCurveTo(425, 262, 420, 225); g.closePath(); ink(g, C.dark); hl(g, [440, 224, 500, 226], 5); }),
    P('Der Lenker', (g) => { rod(g, [728, 262, 715, 205, 775, 190, 800, 215, 770, 240], C.metal, 11); rod(g, [792, 226, 768, 242], C.green, 17); circle(g, 722, 186, 13, C.yellow, 4); }),
    P('Die Lampe', (g, t) => { rod(g, [736, 290, 764, 286], C.metal, 8); rp(g, [758, 266, 10, 786, 260, 4, 786, 314, 4, 758, 306, 10], C.dark); lamp(g, 788, 287, 22, t > 0); }),
    P('Die Pedale', (g, t) => { rod(g, [555, 470, 400, 450], C.dark, 3); gear(g, 555, 470, 40, 14, t * 4, C.yellow, 5, 7); at(g, 555, 470, () => { for (const d of [-1, 1]) { rod(g, [0, 0, d * 34, d * 62], C.metal, 9); at(g, d * 34, d * 62, () => bx(g, -26, -9, 52, 18, 5, C.dark), t ? -t * 4 : 0); } circle(g, 0, 0, 11, C.cream, 4); }, t * 4); })] },

  { name: 'den Krankenwagen', sc: 'road', go: [420, 0], mv: bump, snd: 'bell', parts: [
    P('Das Blaulicht', (g, t) => { beacon(g, 470, 222, 34, t); }),
    P('Der Aufbau', (g) => { bx(g, 270, 215, 410, 285, 22, C.cream, 6); poly(g, [273, 398, 677, 398, 677, 428, 273, 428], C.red, 4); hl(g, [300, 230, 650, 230]); arch(g, 415, 500, 76); }),
    P('Das rote Kreuz', (g) => { circle(g, 390, 312, 66, C.red); box(g, 373, 266, 34, 92, 5, C.white, 0); box(g, 344, 295, 92, 34, 5, C.white, 0); }),
    P('Das Fenster', (g) => { wr(g, 500, 250, 142, 110, 14); line(g, [571, 256, 571, 354], C.ink, 5); }),
    P('Das Fahrerhaus', (g, t) => { rp(g, [676, 500, 8, 676, 278, 12, 800, 278, 34, 868, 388, 22, 925, 402, 26, 925, 500, 14], C.cream, 6); poly(g, [679, 412, 700, 412, 921, 428, 921, 448, 679, 436], C.red, 4); arch(g, 805, 500, 76); lamp(g, 908, 428, 14, t > 0); bx(g, 893, 476, 50, 26, 7, C.metal); box(g, 706, 396, 30, 10, 5, C.metal, 3.5); }),
    P('Die Windschutzscheibe', (g) => { win(g, [698, 300, 10, 792, 300, 20, 844, 387, 8, 698, 387, 8]); }),
    ...wheels([415, 805], 502, 61, C.blue)] },

  { name: 'die Waschmaschine', sc: 'table', snd: 'splash', mv: (t) => [osc(t, 34, 4), 0, osc(t, 29, 0.008)], front: (g, t) => { for (let i = 0; i < 9; i++) { const a = (t * 0.45 + i / 9) % 1; circle(g, 430 + ((i * 83) % 340) + Math.sin(t * 3 + i) * 16, 190 - a * 90, 9 + (i % 3) * 6, GL, 3, C.white); } }, parts: [
    P('Das Gehäuse', (g) => { bx(g, 420, 170, 360, 375, 24, C.cream, 6); circle(g, 600, 405, 128, C.metalD, 5); circle(g, 600, 405, 112, C.ink, 0); }),
    P('Der Sockel', (g) => { box(g, 438, 556, 50, 14, 4, C.dark); box(g, 712, 556, 50, 14, 4, C.dark); bx(g, 416, 534, 368, 28, 8, C.metal); }),
    P('Die Trommel', (g) => { circle(g, 600, 405, 108, C.metal); for (let i = 0; i < 16; i++) { const a = i * 0.3927; circle(g, 600 + Math.cos(a) * 88, 405 + Math.sin(a) * 88, 6, C.ink, 0); } for (let i = 0; i < 3; i++) at(g, 600, 405, () => rp(g, [-9, -100, 5, 9, -100, 5, 7, -64, 5, -7, -64, 5], C.metalD, 4), i * 2.094); }, { mv: spin(6), pv: [600, 405] }),
    P('Die Wäsche', (g) => { el(g, 575, 430, 44, 30, C.red, 4.5, 0.5); el(g, 640, 418, 36, 26, C.yellow, 4.5, -0.6); el(g, 600, 382, 34, 22, C.green, 4.5, 0.1); for (const d of [-8, 6]) line(g, [560 + d, 416, 590 + d, 450], C.cream, 5); }, { after: [2], mv: spin(6), pv: [600, 405] }),
    P('Die Tür', (g, t) => { circle(g, 600, 405, 112, 'rgba(191,228,242,.28)', 0); circle(g, 600, 405, 114, null, 30); circle(g, 600, 405, 114, null, 20, C.blue); bx(g, 700, 385, 34, 44, 9, C.metal); if (t) { g.beginPath(); g.arc(600, 405, 98, 0.25 + Math.sin(t * 6) * 0.12, Math.PI - 0.25 + Math.sin(t * 6) * 0.12); g.closePath(); ink(g, 'rgba(70,180,232,.5)', 0); } g.beginPath(); g.arc(600, 405, 84, 3.5, 4.5); ink(g, null, 11, 'rgba(255,255,255,.75)'); }, { after: [2, 3] }),
    P('Die Bedienleiste', (g) => { bx(g, 416, 166, 368, 96, 22, C.sky); hl(g, [450, 180, 700, 180]); for (const [x, c] of [[628, C.green], [660, C.yellow]] as const) circle(g, x, 214, 9, c, 3.5); }),
    P('Der Drehknopf', (g) => { circle(g, 725, 214, 32, C.red); line(g, [725, 214, 725, 191], C.cream, 8); }, { after: [5], mv: (t) => [0, 0, t * 1.5] }),
    P('Das Waschmittelfach', (g) => { bx(g, 442, 188, 150, 54, 10, C.cream); box(g, 482, 208, 70, 14, 6, C.metalD, 4); }, { after: [5] })] },

  { name: 'die Planierraupe', sc: 'grass', go: [90, 0], mv: (t) => [osc(t, 32, 1.5), 0], snd: 'motor', front: (g, t) => { jet(g, 965, 520, 90, -190, t, C.woodD, 13, 0.7, 12); }, back: (g, t) => { const k = to(t, 1); for (const [x, y, r] of [[1010, 560, 44], [1050, 570, 34], [990, 535, 30]]) circle(g, x, y, r * k, C.wood, 5); }, parts: [
    P('Der Auspuff', (g, t) => { if (t) steam(g, 720, 200, t, -80, 70, 1, '131,153,165'); rod(g, [720, 340, 720, 230], C.metalD, 20); rp(g, [703, 234, 3, 703, 208, 3, 740, 194, 3, 740, 234, 3], C.metal); }),
    P('Die Kabine', (g) => { rp(g, [345, 400, 8, 362, 205, 6, 555, 205, 6, 590, 400, 8], C.yellow); win(g, [385, 232, 10, 455, 232, 8, 455, 345, 8, 375, 345, 8]); win(g, [474, 232, 8, 540, 232, 12, 560, 345, 8, 474, 345, 8]); }),
    P('Das Dach', (g) => { bx(g, 330, 174, 260, 40, 16, C.dark); }),
    P('Der Tank', (g) => { rp(g, [310, 480, 10, 310, 376, 16, 596, 376, 6, 596, 480, 6], C.orange); hl(g, [335, 390, 570, 390]); bolts(g, 340, 410, 340, 450, 570, 410, 570, 450); }),
    P('Der Motor', (g, t) => { rp(g, [584, 480, 8, 584, 345, 20, 612, 320, 16, 800, 332, 26, 812, 480, 10], C.yellow); vents(g, 630, 366, 130, 4, 18, C.yellowD); hl(g, [615, 334, 780, 345]); lamp(g, 795, 368, 15, t > 0); }),
    P('Das Schild', (g) => { hyd(g, 770, 420, 890, 440, 15); rod(g, [600, 520, 890, 520], C.yellowD, 18); g.beginPath(); g.moveTo(890, 350); g.quadraticCurveTo(875, 460, 905, 545); g.lineTo(968, 560); g.quadraticCurveTo(912, 460, 942, 345); g.closePath(); ink(g, C.metal, 6); hl(g, [908, 368, 898, 460]); line(g, [908, 540, 960, 556], C.metalD, 9); }, { mv: (t) => [0, -22 * sw(t, 4)] }),
    P('Die Raupenkette', (g, t) => track(g, 300, 455, 520, 112, t, 6, C.red))] },

  { name: 'den Kran', sc: 'grass', snd: 'motor', parts: [
    P('Der Sockel', (g) => { bx(g, 360, 528, 200, 40, 10, C.metalD); bolts(g, 390, 548, 530, 548); }),
    P('Der Turm', (g) => { for (let y = 285; y < 520; y += 52) { line(g, [432, y, 488, y + 52], C.ink, 11); line(g, [488, y, 432, y + 52], C.ink, 11); line(g, [432, y, 488, y + 52], C.yellow, 5); line(g, [488, y, 432, y + 52], C.yellow, 5); } rod(g, [428, 265, 428, 545], C.yellow, 11); rod(g, [492, 265, 492, 545], C.yellow, 11); }),
    P('Der Ausleger', (g) => { rod(g, [460, 148, 960, 232], C.metal, 4); for (let x = 480; x < 1020; x += 54) { line(g, [x, 262, x + 27, 232, x + 54, 262], C.ink, 11); line(g, [x, 262, x + 27, 232, x + 54, 262], C.yellow, 5); } rod(g, [440, 230, 1030, 230], C.yellow, 9); rod(g, [440, 264, 1045, 264], C.yellow, 11); }),
    P('Der Gegenausleger', (g) => { rod(g, [460, 148, 260, 232], C.metal, 5); rod(g, [440, 246, 225, 246], C.yellow, 17); }),
    P('Das Gegengewicht', (g) => { bx(g, 210, 252, 112, 92, 8, C.metalD); line(g, [220, 297, 312, 297], C.ink, 4); bolts(g, 232, 275, 300, 275, 232, 320, 300, 320); }),
    P('Die Turmspitze', (g) => { rp(g, [436, 262, 4, 452, 142, 6, 468, 142, 6, 484, 262, 4], C.red); hl(g, [452, 236, 460, 164]); }),
    P('Das Führerhaus', (g) => { rp(g, [488, 272, 6, 580, 272, 8, 595, 310, 8, 578, 362, 12, 488, 362, 10], C.red); win(g, [508, 288, 6, 568, 288, 6, 578, 312, 4, 572, 338, 8, 508, 338, 6]); }),
    P('Der Haken', (g, t) => { const y = 118 * (t ? 1 - sw(t, 2.2) : 1); bx(g, 822, 262, 66, 22, 6, C.metalD); line(g, [842, 284, 842, 320 + y], C.ink, 4); line(g, [868, 284, 868, 320 + y], C.ink, 4); at(g, 855, 320 + y, () => { bx(g, -26, -10, 52, 34, 9, C.red); for (const [c, w] of [[C.ink, 19], [C.metal, 10]] as const) { g.beginPath(); g.moveTo(0, 24); g.lineTo(0, 40); g.arc(0, 56, 17, -1.57, 2.7); ink(g, null, w, c); } if (t) { line(g, [0, 72, -48, 98], C.ink, 5); line(g, [0, 72, 48, 98], C.ink, 5); bx(g, -62, 96, 124, 58, 6, C.blue); for (const x of [-32, 0, 32]) line(g, [x, 106, x, 144], C.blueD, 6); } }); }, { mv: (t) => [osc(t, 1.6, 42), 0] })] },

  { name: 'den Gabelstapler', sc: 'table', snd: 'motor', parts: [
    P('Der Hubmast', (g) => { rod(g, [742, 190, 742, 520], C.metalD, 13); rod(g, [776, 190, 776, 520], C.metalD, 13); for (const y of [195, 350, 505]) rod(g, [742, y, 776, y], C.metal, 9); }),
    P('Die Gabel', (g) => { bx(g, 772, 385, 30, 130, 6, C.dark); rp(g, [790, 498, 4, 990, 506, 4, 990, 522, 4, 790, 526, 4], C.dark); }, { mv: (t) => [0, -190 * sw(t, 2.4)] }),
    P('Die Kiste', (g) => { rp(g, [815, 396, 6, 965, 396, 6, 965, 500, 6, 815, 500, 6], C.wood); line(g, [822, 430, 958, 430], C.woodD, 6); line(g, [822, 466, 958, 466], C.woodD, 6); poly(g, [832, 402, 858, 402, 950, 494, 922, 494], C.woodD, 0); star(g, 890, 448, 22, C.yellow, 4); }, { on: 1 }),
    P('Das Dach', (g) => { rod(g, [405, 370, 440, 198], C.dark, 13); rod(g, [715, 390, 665, 198], C.dark, 13); bx(g, 418, 178, 270, 28, 12, C.dark); }),
    P('Das Lenkrad', (g) => { rod(g, [640, 384, 610, 300], C.dark, 7); el(g, 604, 292, 40, 11, C.dark, 4, -0.5); }),
    P('Der Sitz', (g) => { rp(g, [468, 388, 8, 456, 276, 12, 494, 276, 12, 507, 343, 8, 584, 343, 10, 584, 388, 8], C.blue); hl(g, [472, 290, 484, 340]); }),
    P('Der Motorkasten', (g, t) => { rp(g, [330, 510, 26, 330, 385, 40, 470, 372, 20, 600, 385, 14, 632, 440, 14, 655, 370, 20, 725, 380, 16, 735, 510, 12], C.orange); sh(g, [335, 480, 732, 480, 732, 506, 345, 506]); hl(g, [365, 392, 460, 384]); vents(g, 368, 420, 70, 3); lamp(g, 712, 405, 13, t > 0); }),
    ...wheels([420, 675], 512, 50, C.yellow, 0)] },

  { name: 'das Dampfschiff', sc: 'water', go: [150, 0], mv: (t) => [0, osc(t, 2.4, 7), osc(t, 1.8, 0.035)], snd: 'whoosh', parts: [
    ...[520, 660].map((x) => P('Der Schornstein', (g, t) => { if (t) steam(g, x, 172, t + x, -150, 60, 1.2); rp(g, [x - 36, 330, 4, x - 34, 180, 6, x + 34, 180, 6, x + 36, 330, 4], C.red); poly(g, [x - 34, 212, x + 34, 212, x + 35, 238, x - 35, 238], C.cream, 4.5); bx(g, x - 40, 166, 80, 24, 7, C.dark); hl(g, [x - 20, 250, x - 20, 315]); }, { k: 's' })),
    P('Das Oberdeck', (g) => { bx(g, 400, 312, 400, 66, 12, C.cream); for (let i = 0; i < 5; i++) wr(g, 432 + i * 70, 328, 42, 30, 6); }),
    P('Das Hauptdeck', (g) => { bx(g, 355, 368, 490, 72, 12, C.sky); for (let i = 0; i < 6; i++) port(g, 405 + i * 78, 403, 18); }),
    P('Die Flagge', (g) => { rod(g, [312, 435, 295, 285], C.wood, 8); g.beginPath(); g.moveTo(297, 290); g.quadraticCurveTo(265, 270, 235, 295); g.quadraticCurveTo(205, 315, 180, 295); g.lineTo(190, 350); g.quadraticCurveTo(215, 370, 245, 350); g.quadraticCurveTo(275, 328, 303, 345); g.closePath(); ink(g, C.yellow); star(g, 245, 322, 16, C.red, 3); }, { mv: (t) => [0, 0, osc(t, 6, 0.08)], pv: [312, 435] }),
    P('Der Schiffsboden', (g) => { rp(g, [306, 508, 4, 931, 508, 4, 900, 565, 40, 330, 565, 50], C.red, 6); hl(g, [350, 536, 860, 536]); }),
    P('Der Rumpf', (g) => { rp(g, [270, 430, 10, 860, 430, 6, 985, 405, 10, 926, 516, 6, 308, 516, 6], C.dark, 6); hl(g, [290, 444, 860, 444]); line(g, [316, 500, 928, 500], C.cream, 7); }),
    P('Der Anker', (g) => { circle(g, 850, 455, 11, null, 12); circle(g, 850, 455, 11, null, 5, C.metal); rod(g, [850, 468, 850, 528], C.metal, 8); rod(g, [830, 480, 870, 480], C.metal, 7); for (const [c, w] of [[C.ink, 17], [C.metal, 8]] as const) { g.beginPath(); g.arc(850, 500, 33, 0.25, Math.PI - 0.25); ink(g, null, w, c); } }, { mv: (t) => [0, 0, osc(t, 5, 0.15)], pv: [850, 445] })] },

  { name: 'den Roboter', sc: 'table', snd: 'boing', mv: (t) => [osc(t, 5, 22), -Math.abs(Math.sin(t * 10)) * 16, osc(t, 5, 0.06)], front: (g, t) => notes(g, 850, 330, t, 80), parts: [
    ...[-1, 1].map((d) => P('Das Bein', (g) => { const x = 600 + d * 48; rod(g, [x, 445, x, 530], C.metal, 26); for (const y of [470, 492, 514]) line(g, [x - 13, y, x + 13, y], C.metalD, 5); rp(g, [x - 44, 562, 6, x - 40, 526, 18, x + 40, 526, 18, x + 44, 562, 6], C.red); }, { k: 'b' })),
    P('Der linke Arm', (g) => { rod(g, [495, 335, 425, 400, 405, 440], C.metal, 20); circle(g, 495, 335, 24, C.yellow); circle(g, 425, 400, 16, C.yellow, 4); claw(g, 398, 462, 0.35); }, { mv: (t) => [0, 0, 1.2 * sw(t, 5)], pv: [495, 335] }),
    P('Der rechte Arm', (g) => { rod(g, [705, 335, 775, 270, 790, 230], C.metal, 20); circle(g, 705, 335, 24, C.yellow); circle(g, 775, 270, 16, C.yellow, 4); claw(g, 797, 208, Math.PI + 0.3); }, { mv: (t) => [0, 0, 0.9 * sw(t, 5)], pv: [705, 335] }),
    P('Der Körper', (g, t) => { bx(g, 500, 295, 200, 172, 30, C.blue, 6); bolts(g, 520, 315, 680, 315); for (const [x, c] of [[560, C.red], [600, C.yellow], [640, C.green]] as const) circle(g, x, 441, 9, c, 3.5); }),
    P('Das Räderwerk', (g, t) => { box(g, 532, 332, 136, 88, 14, C.cream); gear(g, 575, 376, 27, 9, t * 4, C.yellow, 4); gear(g, 622, 382, 19, 7, -t * 5.3, C.red, 4); }, { after: [4] }),
    P('Die Antenne', (g, t) => { rod(g, [600, 190, 600, 146], C.metal, 8); lamp(g, 600, 138, 17, t % 0.6 > 0.3, C.red); }, { on: 7 }),
    P('Der Kopf', (g, t) => { bx(g, 572, 272, 56, 30, 6, C.metalD); bx(g, 505, 208, 26, 42, 8, C.yellow); bx(g, 669, 208, 26, 42, 8, C.yellow); bx(g, 520, 172, 160, 108, 32, C.cream, 6); face(g, 600, 218, 32, t); for (const d of [-1, 1]) el(g, 600 + d * 55, 243, 10, 6, 'rgba(238,143,168,.7)', 0); }, { mv: (t) => [0, 0, osc(t, 10, 0.1)], pv: [600, 285] })] },

  { name: 'das Polizeiauto', sc: 'road', go: [480, 0], mv: bump, snd: 'bell', parts: [
    P('Das Blaulicht', (g, t) => { beacon(g, 600, 250, 34, t); }),
    P('Das Dach', (g) => { rp(g, [425, 385, 6, 505, 245, 46, 690, 245, 52, 795, 385, 6], C.cream, 6); win(g, [512, 280, 22, 590, 280, 8, 590, 370, 8, 462, 370, 12]); win(g, [612, 280, 8, 682, 280, 24, 748, 370, 12, 612, 370, 8]); hl(g, [530, 260, 680, 260]); }),
    P('Der Kofferraum', (g) => { rp(g, [288, 450, 6, 288, 388, 44, 430, 372, 20, 524, 380, 6, 524, 450, 6], C.blueD, 6); hl(g, [320, 396, 420, 386]); box(g, 286, 404, 17, 28, 6, C.red, 4); }),
    P('Die Motorhaube', (g, t) => { rp(g, [696, 450, 6, 696, 380, 6, 790, 372, 20, 918, 398, 44, 918, 450, 6], C.blueD, 6); hl(g, [715, 390, 800, 385]); lamp(g, 899, 422, 16, t > 0); }),
    P('Die Karosserie', (g) => { bx(g, 266, 474, 44, 28, 8, C.metal); bx(g, 892, 474, 50, 28, 8, C.metal); rp(g, [286, 505, 14, 286, 434, 8, 920, 434, 8, 920, 505, 14], C.blue, 6); poly(g, [289, 442, 917, 442, 917, 464, 289, 464], C.cream, 4); arch(g, 405, 505, 68); arch(g, 805, 505, 68); }),
    P('Die Tür', (g) => { rp(g, [520, 385, 10, 700, 385, 10, 700, 494, 12, 520, 494, 12], C.cream); star(g, 600, 440, 34, C.yellow, 4.5); circle(g, 600, 441, 9, C.blue, 3); box(g, 655, 398, 32, 12, 6, C.metal, 3.5); }),
    ...wheels([405, 805], 502, 60, C.metal)] },

  { name: 'die Bohrmaschine', sc: 'table', snd: 'motor', mv: (t) => [osc(t, 40, 3) + 8 * sw(t, 3), osc(t, 47, 2)], front: (g, t) => { jet(g, 985, 268, -200, -230, t, C.wood, 7, 0.8, 14); }, back: (g, t) => { const k = to(t, 0.4); g.globalAlpha = k; bx(g, 985, 150, 110, 398, 8, C.wood, 6); line(g, [1020, 170, 1020, 530], C.woodD, 5); line(g, [1060, 190, 1060, 520], C.woodD, 5); g.globalAlpha = 1; }, parts: [
    P('Der Bohrer', (g, t) => { rp(g, [778, 257, 2, 958, 257, 2, 985, 269, 2, 958, 281, 2, 778, 281, 2], C.metal); for (let i = 0; i < 7; i++) { const x = 795 + ((i * 25 + t * 160) % 168); line(g, [x, 279, x + 14, 259], C.ink, 5); } }),
    P('Das Bohrfutter', (g) => { rp(g, [700, 220, 6, 745, 220, 8, 796, 246, 8, 796, 292, 8, 745, 318, 8, 700, 318, 6], C.metalD); for (const y of [240, 258, 280, 298]) line(g, [712, y, 742, y], C.ink, 4); hl(g, [750, 234, 785, 252]); }),
    P('Der Schalter', (g) => { rp(g, [525, 340, 6, 574, 340, 10, 558, 402, 14, 515, 402, 8], C.red); hl(g, [548, 356, 544, 380]); }),
    P('Der Griff', (g) => { rp(g, [425, 330, 10, 545, 330, 10, 525, 380, 20, 510, 505, 12, 395, 505, 12, 425, 400, 20], C.dark); for (let i = 0; i < 4; i++) line(g, [440 - i * 5, 405 + i * 22, 490 - i * 4, 405 + i * 22], C.ink, 6); }),
    P('Der Motor', (g) => { rp(g, [345, 210, 44, 622, 206, 6, 622, 342, 6, 345, 342, 40], C.green, 6); vents(g, 385, 245, 62, 4, 18); hl(g, [385, 222, 600, 218], 8); sh(g, [365, 312, 618, 312, 618, 336, 375, 336]); circle(g, 530, 275, 26, C.cream, 4); poly(g, [535, 256, 517, 279, 530, 279, 525, 295, 543, 271, 531, 271], C.yellow, 2.5); }),
    P('Das Getriebe', (g) => { rp(g, [612, 200, 6, 642, 202, 14, 708, 225, 12, 708, 315, 12, 642, 346, 14, 612, 348, 6], C.yellow, 6); hl(g, [634, 216, 688, 236]); bolts(g, 676, 248, 676, 294, 634, 240, 634, 306); }),
    P('Der Akku', (g) => { bx(g, 365, 495, 190, 58, 12, C.yellow, 6); box(g, 395, 515, 70, 20, 6, C.ink, 0); for (let i = 0; i < 3; i++) box(g, 400 + i * 21, 519, 16, 12, 3, C.green, 0); bx(g, 535, 505, 24, 34, 6, C.red); })] },

  { name: 'den Ventilator', sc: 'table', snd: 'whoosh', back: (g, t) => { for (let i = 0; i < 6; i++) { const a = (t * 1.2 + i / 6) % 1, y = 200 + i * 38; for (const d of [-1, 1]) line(g, [600 + d * (170 + a * 280), y, 600 + d * (230 + a * 290), y + Math.sin(t * 4 + i) * 10], C.white, 8); } }, parts: [
    P('Der Fuß', (g) => { g.beginPath(); g.moveTo(480, 562); g.quadraticCurveTo(490, 512, 600, 512); g.quadraticCurveTo(710, 512, 720, 562); g.closePath(); ink(g, C.blue); hl(g, [515, 538, 560, 526]); for (const [x, c] of [[570, C.red], [600, C.yellow], [630, C.green]] as const) circle(g, x, 540, 10, c, 3.5); }),
    P('Die Stange', (g) => { rod(g, [600, 330, 600, 512], C.metal, 20); bx(g, 578, 440, 44, 28, 8, C.yellow); }),
    P('Das hintere Gitter', (g) => { for (let i = 0; i < 12; i++) { const a = i * 0.5236; line(g, [600 + Math.cos(a) * 20, 300 + Math.sin(a) * 20, 600 + Math.cos(a) * 146, 300 + Math.sin(a) * 146], C.metalD, 4); } circle(g, 600, 300, 146, null, 14); circle(g, 600, 300, 146, null, 6, C.metalD); }),
    P('Der Motor', (g) => { bx(g, 540, 265, 120, 92, 34, C.blue); vents(g, 570, 330, 60, 1); rod(g, [600, 300, 600, 306], C.metal, 26); }),
    P('Die Flügel', (g) => { for (let i = 0; i < 4; i++) at(g, 600, 300, () => { g.beginPath(); g.moveTo(-10, -10); g.quadraticCurveTo(-62, -75, -28, -124); g.quadraticCurveTo(42, -132, 46, -78); g.quadraticCurveTo(36, -38, 10, -10); g.closePath(); ink(g, C.yellow); hl(g, [-22, -108, 14, -112]); }, i * Math.PI / 2); circle(g, 600, 300, 27, C.red); }, { mv: spin(19), pv: [600, 300] }),
    P('Das vordere Gitter', (g) => { for (let i = 0; i < 16; i++) { const a = i * 0.3927; line(g, [600 + Math.cos(a) * 34, 300 + Math.sin(a) * 34, 600 + Math.cos(a) * 150, 300 + Math.sin(a) * 150], C.ink, 3); } circle(g, 600, 300, 96, null, 3); circle(g, 600, 300, 34, null, 3); circle(g, 600, 300, 152, null, 20); circle(g, 600, 300, 152, null, 10, C.metal); }, { after: [2, 3, 4] }),
    P('Die Kappe', (g) => { circle(g, 600, 300, 40, C.cream); star(g, 600, 301, 22, C.blue, 3.5); }, { after: [5] })] },

  { name: 'die Lautsprecherbox', sc: 'table', snd: 'boing', mv: (t) => [0, -Math.abs(Math.sin(t * 6.5)) * 8, osc(t, 6.5, 0.04)], front: (g, t) => { wave(g, 720, 440, t, 1, 3, C.orange); wave(g, 480, 440, t, -1, 3, C.orange); notes(g, 790, 300, t, 120); notes(g, 410, 300, t + 0.1, -120); }, parts: [
    P('Der Tragegriff', (g) => { rod(g, [530, 150, 530, 118, 670, 118, 670, 150], C.metal, 13); }),
    P('Das Gehäuse', (g) => { bx(g, 440, 140, 320, 412, 22, C.wood, 6); for (const x of [470, 700]) box(g, x, 550, 34, 14, 4, C.ink, 0); line(g, [450, 200, 450, 480], C.woodD, 4); box(g, 470, 168, 260, 356, 14, C.woodD, 4); }),
    P('Die Frontplatte', (g) => { rr(g, 466, 160, 268, 372, 16); ink(g, C.dark, 5); hl(g, [486, 172, 714, 172], 5); bolts(g, 480, 175, 720, 175, 480, 517, 720, 517); }, { after: [1] }),
    P('Der große Lautsprecher', (g, t) => cone(g, 600, 432, 92, t, C.red), { after: [2] }),
    P('Der mittlere Lautsprecher', (g, t) => cone(g, 600, 283, 54, t, C.yellow), { after: [2] }),
    P('Der kleine Lautsprecher', (g, t) => cone(g, 600, 194, 32, t, C.blue), { after: [2] }),
    P('Der Lautstärkeregler', (g) => { circle(g, 694, 322, 28, C.metal); line(g, [694, 322, 694, 303], C.red, 7); }, { after: [2], mv: (t) => [0, 0, 2 * to(t, 1)] })] },

  { name: 'den Betonmischer', sc: 'road', go: [260, 0], mv: bump, snd: 'motor', parts: [
    P('Die Trommel', (g, t) => { at(g, 465, 305, () => { const q = [-205, -48, 14, -205, 50, 14, -90, 118, 40, 95, 112, 34, 165, 45, 20, 165, -45, 20, 95, -112, 34, -90, -118, 40]; rp(g, q, C.cream, 6); const o = (t * 90) % 90; for (let i = -1; i < 5; i++) { const x = -190 + i * 90 + o; if (x < -172 || x > 128) continue; const h = x < -90 ? 52 + (x + 205) * 0.55 : x < 85 ? 111 : 100 - (x - 85) * 0.9; g.beginPath(); g.moveTo(x, -h); g.quadraticCurveTo(x + 48, 0, x + 6, h); g.lineWidth = 17; g.lineCap = 'butt'; g.strokeStyle = C.red; g.stroke(); } rp(g, q, null, 6); hl(g, [-80, -98, 80, -93], 9); }, -0.18); }),
    P('Der Einfülltrichter', (g) => { rp(g, [205, 212, 8, 326, 226, 8, 296, 296, 10, 238, 292, 10], C.metal); hl(g, [226, 228, 300, 237]); }),
    P('Die Rutsche', (g) => { rod(g, [285, 372, 312, 440], C.metal, 9); rp(g, [218, 382, 10, 290, 366, 10, 264, 484, 8, 206, 504, 8], C.orange); hl(g, [240, 394, 228, 474]); }),
    P('Das Fahrgestell', (g) => { bx(g, 285, 428, 420, 46, 8, C.dark); rp(g, [600, 430, 6, 615, 330, 10, 660, 330, 10, 680, 430, 6], C.metalD); rp(g, [320, 430, 6, 345, 370, 10, 385, 370, 10, 410, 430, 6], C.metalD); bolts(g, 520, 452, 560, 452, 600, 452); }),
    P('Das Fahrerhaus', (g, t) => { rp(g, [695, 482, 10, 695, 248, 26, 860, 248, 30, 905, 370, 14, 920, 482, 12], C.red, 6); win(g, [720, 276, 10, 846, 276, 18, 880, 368, 8, 720, 368, 8]); hl(g, [722, 262, 845, 262]); line(g, [790, 380, 790, 470], C.redD, 5); box(g, 742, 392, 30, 11, 5, C.cream, 3.5); lamp(g, 902, 415, 14, t > 0); bx(g, 885, 462, 52, 26, 7, C.metal); }),
    ...wheels([390, 520, 810], 505, 57, C.yellow)] },

  { name: 'die Straßenbahn', sc: 'rail', go: [330, 0], mv: (t) => [osc(t, 11, 2), osc(t, 8, 2)], snd: 'bell', back: (g, t) => { line(g, [40, 150, 1160, 150], C.ink, 5); spark(g, 600, 150, t); }, parts: [
    P('Der Stromabnehmer', (g) => { rod(g, [555, 232, 640, 192, 600, 158], C.metalD, 9); rod(g, [645, 232, 560, 192, 600, 158], C.metalD, 9); rod(g, [545, 155, 655, 155], C.red, 9); }),
    ...[390, 810].map((x) => P('Das Fahrgestell', (g, t) => { for (const d of [-48, 48]) spoke(g, x + d, 520, 40, t * 8, 6, C.metal, 11, 7); bx(g, x - 70, 488, 140, 26, 8, C.dark); }, { k: 'f' })),
    P('Das Dach', (g) => { bx(g, 330, 214, 540, 36, 12, C.metalD); for (const x of [420, 700]) box(g, x, 222, 80, 14, 5, C.metal, 4); }),
    P('Der hintere Wagen', (g) => { rp(g, [222, 495, 14, 230, 300, 40, 290, 240, 40, 560, 240, 4, 560, 495, 4], C.red, 6); poly(g, [228, 415, 556, 415, 556, 440, 226, 440], C.cream, 4.5); hl(g, [300, 256, 460, 256], 8); for (const x of [255, 365]) wr(g, x, 282, 92, 104, 14); lamp(g, 246, 465, 14, false, C.orange); }),
    P('Der vordere Wagen', (g, t) => { rp(g, [978, 495, 14, 970, 300, 40, 910, 240, 40, 548, 240, 4, 548, 495, 4], C.red, 6); poly(g, [972, 415, 552, 415, 552, 440, 974, 440], C.cream, 4.5); hl(g, [900, 256, 740, 256], 8); for (const x of [640, 745]) wr(g, x, 282, 92, 104, 14); wr(g, 850, 282, 102, 104, 20); lamp(g, 955, 465, 15, t > 0); }),
    P('Die linke Tür', (g) => { bx(g, 471, 268, 78, 226, 10, C.yellow); wr(g, 486, 290, 48, 110, 8); line(g, [537, 420, 537, 455], C.ink, 6); }, { after: [4, 5], mv: (t) => [-60 * (t && t < 0.5 ? 1 - to(t, 0.4) : 0), 0] }),
    P('Die rechte Tür', (g) => { bx(g, 549, 268, 78, 226, 10, C.yellow); wr(g, 564, 290, 48, 110, 8); line(g, [560, 420, 560, 455], C.ink, 6); }, { after: [4, 5], mv: (t) => [60 * (t && t < 0.5 ? 1 - to(t, 0.4) : 0), 0] })] },
];
function claw(g: G, x: number, y: number, r: number) { at(g, x, y, () => { for (const d of [-1, 1]) { rod(g, [0, -8, d * 24, 8, d * 13, 34], C.red, 10); } bx(g, -20, -20, 40, 24, 8, C.metalD); }, r); }
function spark(g: G, x: number, y: number, t: number) { if (t * 5 % 2 > 0.8) return; for (let i = 0; i < 5; i++) { const a = i * 0.7 + 0.2; line(g, [x + Math.cos(a) * 14, y + Math.sin(a) * 14, x + Math.cos(a) * 34, y + Math.sin(a) * 34], C.yellow, 6); } }
