import type { G } from '../../core/types';
import { C, at, box, bulb, circle, gear, ink, line, poly, star } from '../../core/art';
import { P, shift, bolts, bx, el, face, flame, flow, hl, lamp, osc, port, rod, rp, sh, steam, sw, to, wave, wh, wr, type D, type Model } from './kit';

// ---------------------------------------------------------------- Quatsch-Teile, die nicht zum Modell gehören
export const Q: Record<'banane' | 'socke' | 'fisch' | 'loeffel' | 'ente' | 'blume' | 'magnet' | 'zahnrad' | 'schluessel' | 'rad', D> = {
  banane: (g) => { g.beginPath(); g.moveTo(-60, -40); g.quadraticCurveTo(-40, 50, 60, 30); g.quadraticCurveTo(70, 44, 52, 52); g.quadraticCurveTo(-70, 84, -78, -36); g.closePath(); ink(g, C.yellow); line(g, [-70, -40, -66, -56], C.woodD, 12); },
  socke: (g) => { rp(g, [-30, -60, 6, 20, -60, 6, 20, 10, 10, 62, 28, 22, 50, 62, 22, -30, 50, 26], C.red); poly(g, [-30, -60, 20, -60, 20, -40, -30, -40], C.cream, 4.5); for (const y of [-22, 0]) line(g, [-24, y, 14, y], C.cream, 8); },
  fisch: (g) => { poly(g, [-40, 0, -78, -32, -78, 32], C.orange); el(g, 6, 0, 56, 36, C.orange); circle(g, 34, -8, 7, C.white, 3.5); for (const x of [-14, 6]) { g.beginPath(); g.arc(x - 12, 0, 18, -0.9, 0.9); ink(g, null, 5, C.cream); } },
  loeffel: (g) => { rod(g, [0, 0, 0, 74], C.metal, 11); el(g, 0, -34, 26, 38, C.metal); el(g, 0, -34, 14, 24, C.metalD, 0); },
  ente: (g) => { g.beginPath(); g.moveTo(-64, -10); g.quadraticCurveTo(-54, 46, 0, 46); g.quadraticCurveTo(58, 46, 50, 0); g.quadraticCurveTo(-20, 10, -64, -10); g.closePath(); ink(g, C.yellow); circle(g, 26, -28, 32, C.yellow); poly(g, [54, -36, 84, -24, 54, -14], C.orange); circle(g, 34, -36, 5, C.ink, 0); },
  blume: (g) => { rod(g, [0, 0, 0, 72], C.greenD, 7); el(g, 20, 44, 20, 10, C.green, 4, -0.5); for (let i = 0; i < 6; i++) circle(g, Math.cos(i * 1.047) * 28, -24 + Math.sin(i * 1.047) * 28, 19, C.pink, 4.5); circle(g, 0, -24, 17, C.yellow, 4.5); },
  magnet: (g) => { for (const [c, w] of [[C.ink, 43], [C.red, 33]] as const) { g.beginPath(); g.moveTo(-36, 50); g.lineTo(-36, -8); g.arc(0, -8, 36, Math.PI, 0); g.lineTo(36, 50); g.lineWidth = w; g.lineCap = 'butt'; g.strokeStyle = c; g.stroke(); } for (const d of [-1, 1]) box(g, d * 36 - 19, 34, 38, 24, 3, C.cream); },
  zahnrad: (g) => gear(g, 0, 0, 50, 10, 0.2, C.purple),
  schluessel: (g) => { rod(g, [0, 0, 66, 0], C.yellow, 11); rod(g, [48, 0, 48, 22], C.yellow, 8); rod(g, [66, 0, 66, 18], C.yellow, 8); circle(g, -30, 0, 32, C.yellow); circle(g, -30, 0, 13, C.cream, 4.5); },
  rad: (g) => wh(g, 0, 0, 52, 0, C.pink),
};
/** Solarmodul mit Zellen; an = Lichtpunkte. */
const solar = (g: G, x: number, y: number, w: number, h: number, nx: number, ny: number, t = 0) => { box(g, x, y, w, h, 6, C.blueD); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const cw = (w - 10) / nx, ch = (h - 10) / ny; box(g, x + 6 + i * cw, y + 6 + j * ch, cw - 3, ch - 3, 3, t && Math.floor(t * 5) % (nx + ny) === i + j ? C.waterL : C.blue, 0); line(g, [x + 11 + i * cw, y + ch * (j + 0.7), x + 5 + (i + 0.55) * cw, y + 12 + ch * j], 'rgba(255,255,255,.35)', 4); } };
const dish = (g: G, x: number, y: number, r: number, a: number) => at(g, x, y, () => { rod(g, [0, 8, 0, -r * 0.72], C.metal, 6); circle(g, 0, -r * 0.76, 9, C.red, 4); g.beginPath(); g.moveTo(-r, -r * 0.35); g.quadraticCurveTo(0, r * 0.95, r, -r * 0.35); g.quadraticCurveTo(0, -r * 0.05, -r, -r * 0.35); g.closePath(); ink(g, C.cream); hl(g, [-r * 0.6, r * 0.05, -r * 0.2, r * 0.25]); }, a);

export const T3A: Model[] = [
  { name: 'den Satelliten', sc: 'space', go: [60, 0], mv: (t) => [osc(t, 1.3, 14), osc(t, 1.8, 12), osc(t, 1.1, 0.07)], snd: 'popS', front: (g, t) => { at(g, 495, 250, () => wave(g, 0, 0, t, 1, 3, C.glow), -2.35); }, decoys: [Q.banane], parts: shift([
    ...[-1, 1].map((d) => P('Das Solarmodul', (g, t) => { const x = d < 0 ? 120 : 760; rod(g, d < 0 ? [440, 340, 510, 340] : [690, 340, 760, 340], C.metal, 10); solar(g, x, 270, 320, 140, 5, 2, t); }, { k: `p${d}` })),
    P('Die Düse', (g, t) => { if (t && t % 0.8 < 0.35) flame(g, 600, 505, 40, 70, t); rp(g, [578, 435, 4, 622, 435, 4, 622, 465, 4, 645, 508, 8, 555, 508, 8, 578, 465, 4], C.metalD); hl(g, [588, 470, 576, 496]); }),
    P('Die Schüssel', (g) => dish(g, 530, 225, 66, -0.6)),
    P('Die Antenne', (g) => { rod(g, [660, 255, 675, 160], C.metal, 7); circle(g, 676, 155, 11, C.red); rod(g, [648, 205, 690, 211], C.metal, 5); rod(g, [655, 228, 682, 232], C.metal, 5); }),
    P('Der Körper', (g) => { bx(g, 510, 240, 180, 200, 18, C.yellow, 6); for (const y of [290, 390]) line(g, [516, y, 684, y], C.yellowD, 5); line(g, [555, 246, 555, 434], C.yellowD, 5); line(g, [645, 246, 645, 434], C.yellowD, 5); bolts(g, 530, 262, 670, 262, 530, 420, 670, 420); }),
    P('Die Kamera', (g, t) => { bx(g, 555, 300, 90, 80, 14, C.metal); port(g, 600, 340, 31, t && t % 1 < 0.15 ? C.glow : C.sky, C.dark); circle(g, 634, 311, 5, C.red, 3); })], 0, 55) },


  { name: 'die Raumstation', sc: 'space', go: [80, 0], mv: (t) => [osc(t, 1, 16), osc(t, 1.5, 12), osc(t, 0.9, 0.05)], snd: 'popS', decoys: [Q.ente], parts: [
    ...[-1, 1].map((d) => P('Der Solarflügel', (g, t) => { const x = 600 + d * 330; rod(g, [600 + d * 150, 345, x, 345], C.metal, 9); solar(g, x - 62, 165, 124, 155, 2, 3, t); solar(g, x - 62, 372, 124, 155, 2, 3, t); rod(g, [x, 160, x, 532], C.metal, 7); }, { k: 'p' })),
    P('Das Labor', (g) => { rp(g, [562, 335, 6, 562, 190, 30, 598, 158, 14, 640, 158, 14, 676, 190, 30, 676, 335, 6], C.red); line(g, [566, 215, 672, 215], C.redD, 5); port(g, 619, 262, 28); hl(g, [577, 222, 577, 310]); }),
    P('Die Raumkapsel', (g, t) => { if (t && t % 1 < 0.3) flame(g, 610, 568, 30, 34, t); rp(g, [582, 385, 6, 640, 385, 6, 640, 420, 4, 672, 505, 16, 662, 560, 12, 560, 560, 12, 550, 505, 16, 582, 420, 4], C.cream); poly(g, [553, 518, 669, 518, 664, 540, 558, 540], C.orange, 4); port(g, 611, 472, 22); }),
    P('Das Wohnmodul', (g) => { bx(g, 420, 297, 150, 100, 42, C.metal, 6); port(g, 486, 347, 24, C.glow, C.yellow); hl(g, [462, 311, 540, 311]); }),
    P('Die Luftschleuse', (g) => { bx(g, 652, 297, 128, 100, 42, C.metal, 6); port(g, 722, 347, 24, C.sky, C.orange); hl(g, [675, 311, 740, 311]); }),
    P('Das Hauptmodul', (g) => { bx(g, 548, 289, 124, 116, 14, C.metalD, 6); for (const x of [582, 638]) port(g, x, 347, 20, C.glow, C.yellow); bolts(g, 562, 304, 658, 304, 562, 390, 658, 390); }),
    P('Der Greifarm', (g) => { rod(g, [735, 300, 770, 220, 850, 245], C.orange, 11); circle(g, 735, 300, 13, C.cream, 4); circle(g, 770, 220, 12, C.cream, 4); for (const d of [-1, 1]) rod(g, [854, 246, 875, 250 + d * 18, 892, 254 + d * 8], C.metalD, 6); }, { mv: (t) => [0, 0, osc(t, 2.2, 0.22)], pv: [735, 300] }),
    P('Die Schüssel', (g) => { dish(g, 470, 272, 48, -0.5); }, { mv: (t) => [0, 0, osc(t, 1.8, 0.35)], pv: [470, 290] })] },

  { name: 'das Windkraftwerk', sc: 'grass', go: [40, 0], snd: 'whoosh', decoys: [Q.loeffel], front: (g, t) => { flow(g, [770, 330, 770, 330, 770, 555, 940, 555, 940, 520], t, C.glow, 7); }, parts: [
    P('Das Fundament', (g) => { bx(g, 684, 544, 174, 32, 8, C.metalD); bolts(g, 706, 560, 836, 560); }),
    P('Der Turm', (g) => { rp(g, [736, 330, 5, 806, 330, 5, 830, 552, 6, 712, 552, 6], C.cream, 6); sh(g, [790, 335, 804, 335, 825, 547, 800, 547]); poly(g, [728, 412, 815, 412, 818, 440, 725, 440], C.red, 4); }),
    P('Die Gondel', (g) => { rp(g, [500, 212, 30, 900, 212, 44, 930, 275, 30, 900, 338, 30, 500, 338, 30], C.metal, 6); rp(g, [535, 232, 14, 880, 232, 24, 895, 275, 14, 880, 320, 14, 535, 320, 14], C.dark, 4.5); hl(g, [530, 222, 880, 222], 5); }),
    P('Das Getriebe', (g, t) => { rod(g, [505, 276, 580, 276], C.metal, 14); gear(g, 615, 276, 38, 12, t * 3, C.yellow, 4.5); gear(g, 673, 276, 24, 8, -t * 4.5 + 0.2, C.red, 4.5); }, { after: [2] }),
    P('Der Generator', (g, t) => { rod(g, [700, 276, 745, 276], C.metal, 10); bx(g, 740, 242, 125, 68, 12, C.green); for (let i = 0; i < 4; i++) line(g, [765 + i * 14, 256, 765 + i * 14, 298], C.orange, 7); poly(g, [840, 254, 824, 280, 836, 280, 829, 300, 849, 272, 838, 272], t ? C.glow : C.yellow, 3.5); }, { after: [2] }),
    P('Die Windfahne', (g) => { rod(g, [868, 214, 868, 160], C.metal, 7); poly(g, [868, 160, 940, 142, 930, 163, 940, 184], C.red); circle(g, 868, 160, 8, C.yellow, 3.5); }, { mv: (t) => [0, 0, osc(t, 7, 0.1)], pv: [868, 165] }),
    P('Das Häuschen', (g, t) => { rp(g, [885, 565, 5, 885, 495, 4, 940, 445, 6, 995, 495, 4, 995, 565, 5], C.cream); poly(g, [872, 500, 940, 436, 1008, 500, 996, 510, 940, 460, 884, 510], C.red); wr(g, 918, 505, 44, 40, 6, t ? C.glow : C.metalD); }),
    P('Die Flügel', (g, t) => { const k = t ? Math.cos(t * 7) : 1; if (t) el(g, 488, 276, 20, 140, 'rgba(255,255,255,.3)', 0); for (const d of [-1, 1]) at(g, 482, 276, () => { g.beginPath(); g.moveTo(-9, 0); g.quadraticCurveTo(-34, -40, -10, -142); g.quadraticCurveTo(14, -80, 9, 0); g.closePath(); ink(g, C.white); hl(g, [-10, -40, -8, -100], 4); }, 0, 1, d * (Math.abs(k) < 0.15 ? 0.15 : k)); }),
    P('Die Nabe', (g) => { g.beginPath(); g.moveTo(506, 244); g.quadraticCurveTo(446, 250, 440, 276); g.quadraticCurveTo(446, 302, 506, 308); g.closePath(); ink(g, C.red); })] },

  { name: 'das Teleskop', sc: 'night', snd: 'bell', back: (g, t) => { for (let i = 0; i < 9; i++) star(g, 90 + ((i * 263) % 1010), 160 + ((i * 97) % 150), (12 + (i % 3) * 7) * Math.min(1, Math.max(0, t * 2 - i * 0.12)) * (1 + 0.2 * Math.sin(t * 7 + i)) + 0.01, C.yellow, 3, t * 0.4); const a = (t * 0.8) % 1.6; line(g, [1100 - a * 700, 150 + a * 160, 1170 - a * 700, 134 + a * 160], C.glow, 8); }, decoys: [Q.fisch], parts: [
    P('Das Stativ', (g) => { rod(g, [600, 385, 600, 560], C.woodD, 13); rod(g, [590, 380, 478, 562], C.wood, 15); rod(g, [610, 380, 722, 562], C.wood, 15); rod(g, [535, 470, 665, 470], C.metal, 6); circle(g, 478, 562, 9, C.dark, 3); circle(g, 722, 562, 9, C.dark, 3); }),
    P('Das Gegengewicht', (g) => { rod(g, [600, 360, 500, 415], C.metal, 9); at(g, 510, 410, () => { bx(g, -26, -30, 50, 60, 10, C.metalD); }, -0.5); }),
    P('Das hintere Rohr', (g) => at(g, 600, 300, () => { bx(g, -172, -38, 180, 76, 8, C.blue, 6); box(g, -128, -40, 24, 80, 4, C.yellow, 4.5); }, -0.35)),
    P('Das vordere Rohr', (g) => at(g, 600, 300, () => { bx(g, -14, -47, 176, 94, 10, C.blueD, 6); box(g, 100, -49, 24, 98, 4, C.yellow, 4.5); star(g, 52, 0, 26, C.yellow, 4); }, -0.35)),
    P('Die große Linse', (g, t) => at(g, 600, 300, () => { rp(g, [156, -46, 4, 230, -62, 8, 230, 62, 8, 156, 46, 4], C.red); el(g, 232, 0, 17, 60, t ? C.waterL : C.sky); g.beginPath(); g.ellipse(232, 0, 9, 42, 0, 3.4, 4.6); ink(g, null, 5, 'rgba(255,255,255,.9)'); }, -0.35)),
    P('Das Okular', (g) => at(g, 600, 300, () => { bx(g, -222, -24, 56, 48, 8, C.metal); bx(g, -252, -32, 36, 64, 10, C.dark); }, -0.35)),
    P('Der Sucher', (g) => at(g, 600, 300, () => { rod(g, [-60, -48, -60, -66], C.metalD, 8); rod(g, [10, -48, 10, -66], C.metalD, 8); bx(g, -90, -92, 128, 30, 10, C.green); bx(g, 34, -98, 20, 42, 6, C.yellow); }, -0.35)),
    P('Das Gelenk', (g) => { bx(g, 566, 322, 68, 70, 14, C.metalD); circle(g, 600, 348, 21, C.yellow); bolts(g, 600, 348); })] },

  { name: 'die Kaffeemühle', sc: 'table', snd: 'click', decoys: [Q.socke], front: (g, t) => { for (let i = 0; i < 7; i++) { const a = (t * 1.1 + i / 7) % 1; el(g, 575 + ((i * 23) % 52), 262 + a * 80, 9, 6, C.woodD, 3, i + t * 3); el(g, 565 + ((i * 31) % 72), 420 + a * 70, 5, 4, C.woodD, 0); } }, parts: [
    P('Der Boden', (g) => { bx(g, 400, 532, 400, 34, 10, C.woodD); }),
    P('Das Gehäuse', (g) => { rp(g, [440, 330, 14, 760, 330, 14, 778, 538, 8, 422, 538, 8], C.wood, 6); box(g, 508, 350, 184, 118, 12, C.dark); hl(g, [460, 342, 740, 342]); }),
    P('Der Trichter', (g) => { rp(g, [485, 235, 8, 715, 235, 8, 640, 332, 10, 560, 332, 10], C.metal, 6); el(g, 600, 237, 114, 19, C.metalD); hl(g, [512, 268, 556, 318]); }),
    P('Die Kaffeebohnen', (g) => { el(g, 600, 232, 98, 17, C.woodD); for (let i = 0; i < 9; i++) el(g, 528 + i * 18, 229 + (i % 3) * 6 - 6, 13, 9, C.wood, 3, i); }, { after: [2] }),
    P('Die Achse', (g) => { rod(g, [600, 190, 600, 440], C.metal, 11); }, { after: [1, 2] }),
    P('Das Mahlwerk', (g, t) => { rp(g, [540, 368, 6, 660, 368, 6, 632, 440, 10, 568, 440, 10], C.metalD); const o = (t * 60) % 24; for (let i = 0; i < 5; i++) { const x = 548 + i * 24 - o + 12; if (x > 552 && x < 648) line(g, [x, 376, 600 + (x - 600) * 0.55, 432], C.ink, 5); } bx(g, 532, 360, 136, 16, 6, C.yellow); }, { after: [4] }),
    P('Die Schublade', (g) => { bx(g, 500, 478, 200, 56, 8, C.yellow); circle(g, 600, 506, 12, C.metal, 4); }, { mv: (t) => [0, 6 * sw(t, 5), 0] }),
    P('Die Kurbel', (g, t) => { const c = t ? Math.cos(t * 6) : 1; rod(g, [600, 184, 600 + 150 * c, 178], C.metal, 11); circle(g, 600, 186, 14, C.yellow); at(g, 600 + 150 * c, 178, () => { rod(g, [0, 0, 0, -18], C.metal, 7); circle(g, 0, -28, 17, C.red); }); }, { after: [4] }),
    P('Die Tasse', (g, t) => { if (t) steam(g, 885, 455, t, 10, 110, 0.8); circle(g, 940, 512, 22, null, 17); circle(g, 940, 512, 22, null, 7, C.blue); rp(g, [830, 465, 6, 940, 465, 6, 928, 556, 24, 842, 556, 24], C.blue); el(g, 885, 466, 54, 11, C.cream); if (t) el(g, 885, 466, 42, 6, C.woodD, 0); star(g, 885, 514, 20, C.yellow, 4); bx(g, 815, 554, 140, 14, 7, C.cream); })] },

  { name: 'den Drucker', sc: 'table', snd: 'click', decoys: [Q.blume], parts: [
    P('Das Papier', (g) => { rp(g, [480, 150, 4, 715, 150, 4, 725, 320, 4, 470, 320, 4], C.white); rp(g, [495, 140, 4, 705, 140, 4, 712, 300, 4, 488, 300, 4], C.white, 4); line(g, [530, 180, 670, 180], C.metal, 5); }, { mv: (t) => [0, 26 * to(t, 2), 0] }),
    P('Das Gehäuse', (g) => { rp(g, [326, 318, 6, 874, 318, 6, 893, 512, 6, 307, 512, 6], C.metal, 6); box(g, 400, 328, 400, 122, 14, C.dark); box(g, 420, 474, 360, 26, 8, C.ink, 0); }),
    P('Der Deckel', (g) => { rp(g, [340, 288, 24, 860, 288, 24, 880, 328, 8, 320, 328, 8], C.blue, 6); hl(g, [370, 301, 830, 301]); }),
    P('Das Unterteil', (g) => { for (const x of [340, 800]) box(g, x, 542, 60, 14, 4, C.dark); rp(g, [303, 502, 6, 897, 502, 6, 900, 545, 20, 300, 545, 20], C.blue, 6); }),
    P('Die Walze', (g, t) => { bx(g, 418, 418, 364, 26, 12, C.metalD); for (let i = 0; i < 5; i++) { bx(g, 440 + i * 68, 412, 40, 38, 8, C.dark); line(g, [444 + i * 68, 418 + (t * 60 + i * 7) % 26, 476 + i * 68, 418 + (t * 60 + i * 7) % 26], C.metal, 3); } }, { after: [1] }),
    P('Die Stange', (g) => { rod(g, [412, 352, 788, 352], C.metal, 9); }, { after: [1] }),
    P('Der Druckkopf', (g) => { poly(g, [582, 392, 618, 392, 608, 412, 592, 412], C.ink, 0); bx(g, 540, 330, 120, 68, 8, C.cream); }, { after: [5], mv: (t) => [osc(t, 6, 118), 0] }),
    P('Die Farbpatronen', (g) => { [C.blue, C.pink, C.yellow].forEach((c, i) => { bx(g, 548 + i * 36, 337, 32, 44, 5, c, 4); }); }, { on: 6, after: [6] }),
    P('Die Tasten', (g, t) => { bx(g, 808, 335, 58, 104, 10, C.cream); circle(g, 837, 358, 11, t ? C.green : C.metal, 4); box(g, 822, 380, 30, 16, 5, C.yellow, 4); box(g, 822, 406, 30, 16, 5, C.red, 4); }),
    P('Das Bild', (g, t) => { const k = t ? 0.05 + 0.95 * to(t % 3.2, 1.3) : 1; at(g, 600, 484, () => { poly(g, [-145, 0, 145, 0, 175, 108, -175, 108], C.white); poly(g, [-126, 14, 126, 14, 146, 94, -146, 94], C.sky, 0); poly(g, [-130, 66, 0, 40, 142, 78, 146, 94, -146, 94], C.green, 0); circle(g, 86, 34, 13, C.yellow, 0); bx(g, -52, 52, 70, 22, 6, C.red, 3.5); bx(g, -38, 36, 40, 20, 6, C.red, 3.5); circle(g, -36, 76, 9, C.dark, 3); circle(g, 4, 76, 9, C.dark, 3); }, 0, 1, k); }, { after: [3] })] },

  { name: 'das Mondauto', sc: 'moon', go: [170, 0], mv: (t) => [0, -Math.abs(Math.sin(t * 3.4)) * 16, osc(t, 3.4, 0.025)], snd: 'boing', decoys: [Q.rad], parts: [
    P('Die Schüssel', (g) => { rod(g, [860, 400, 860, 250], C.metal, 9); dish(g, 860, 225, 74, 0.45); }, { mv: (t) => [0, 0, osc(t, 2, 0.14)], pv: [860, 400] }),
    P('Der Sauerstofftank', (g) => { rp(g, [458, 292, 16, 508, 292, 10, 520, 408, 10, 458, 420, 12], C.orange); line(g, [466, 332, 508, 332], C.ink, 5); hl(g, [472, 306, 492, 306]); }),
    P('Die Astronautin', (g, t) => { rp(g, [520, 300, 30, 590, 300, 24, 600, 385, 14, 665, 392, 16, 672, 440, 10, 520, 430, 20], C.white); rod(g, [575, 325, 640, 355], C.white, 20); circle(g, 556, 250, 54, C.white, 6); el(g, 572, 252, 36, 34, C.blueD); face(g, 576, 250, 12, t); g.beginPath(); g.arc(566, 248, 24, 3.4, 4.4); ink(g, null, 5, 'rgba(255,255,255,.8)'); }),
    P('Das Steuer', (g) => { rod(g, [700, 430, 662, 350], C.metalD, 9); circle(g, 660, 345, 13, C.red); }, { mv: (t) => [0, 0, osc(t, 6, 0.1)], pv: [700, 430] }),
    P('Das Solardach', (g, t) => { rod(g, [400, 420, 370, 205], C.metal, 9); at(g, 362, 205, () => solar(g, -100, -24, 190, 46, 5, 1, t), -0.12); }),
    P('Der Rahmen', (g, t) => { rp(g, [310, 420, 14, 760, 420, 10, 905, 395, 16, 920, 450, 14, 880, 482, 14, 330, 482, 20], C.yellow, 6); hl(g, [335, 432, 750, 432]); for (const x of [390, 600, 810]) line(g, [x, 474, x, 505], C.ink, 14); bolts(g, 460, 460, 530, 460, 670, 460, 740, 460); lamp(g, 908, 420, 14, t > 0, C.cream); }),
    ...[390, 600, 810].map((x) => P('Das Rad', (g, t) => { circle(g, x, 508, 56, C.metal, 6); at(g, x, 508, () => { for (let i = 0; i < 9; i++) { const a = i * 0.698; line(g, [Math.cos(a) * 28, Math.sin(a) * 28, Math.cos(a + 0.35) * 53, Math.sin(a + 0.35) * 53], C.ink, 4); line(g, [Math.cos(a) * 28, Math.sin(a) * 28, Math.cos(a - 0.35) * 53, Math.sin(a - 0.35) * 53], C.ink, 4); } circle(g, 0, 0, 27, C.orange); circle(g, 0, 0, 9, C.cream, 4); line(g, [0, -12, 0, -21], C.cream, 6); }, t * 3); }, { k: 'w' }))] },

  { name: 'das Solarhaus', sc: 'grass', snd: 'power', back: (g, t) => { for (let i = 0; i < 9; i++) { const a = i * 0.7 + t; line(g, [1050 + Math.cos(a) * 56, 200 + Math.sin(a) * 56, 1050 + Math.cos(a) * 78, 200 + Math.sin(a) * 78], C.yellow, 9); } }, front: (g, t) => { flow(g, [770, 270, 852, 330, 852, 430, 760, 470], t, C.glow, 5); flow(g, [700, 470, 560, 470, 560, 330], t + 0.2, C.glow, 5); }, decoys: [Q.magnet], parts: [
    P('Der Dachboden', (g) => { rp(g, [360, 338, 4, 600, 165, 4, 840, 338, 4], C.cream, 6); wr(g, 562, 238, 76, 66, 12); line(g, [600, 242, 600, 300], C.ink, 4); }),
    P('Das linke Zimmer', (g) => { rp(g, [360, 330, 4, 602, 330, 4, 602, 562, 6, 360, 562, 6], C.cream, 6); box(g, 382, 348, 196, 198, 8, '#f7e6c1', 4); sh(g, [382, 526, 578, 526, 578, 546, 382, 546]); }),
    P('Das rechte Zimmer', (g) => { rp(g, [598, 330, 4, 840, 330, 4, 840, 562, 6, 598, 562, 6], C.cream, 6); box(g, 622, 348, 196, 198, 8, '#f7e6c1', 4); sh(g, [622, 526, 818, 526, 818, 546, 622, 546]); }),
    P('Das Dach', (g) => { rp(g, [322, 322, 10, 600, 140, 14, 878, 322, 10, 858, 350, 10, 600, 184, 6, 342, 350, 10], C.red, 6); bx(g, 425, 165, 44, 74, 5, C.wood); bx(g, 418, 155, 58, 18, 5, C.redD); }),
    P('Das Solarmodul', (g, t) => at(g, 740, 235, () => solar(g, -100, -58, 190, 40, 5, 1, t), 0.58), { after: [3] }),
    P('Das Kabel', (g) => { rod(g, [768, 292, 852, 345, 852, 440, 775, 478, 560, 478, 560, 372, 505, 360], C.dark, 7); }, { after: [1, 2] }),
    P('Die Batterie', (g, t) => { bx(g, 688, 415, 92, 116, 12, C.green); bx(g, 712, 400, 44, 18, 5, C.metal); for (let i = 0; i < 3; i++) box(g, 706, 500 - i * 26, 56, 18, 4, t * 3 > i ? C.glow : C.greenD, 3.5); }, { after: [2] }),
    P('Die Lampe', (g, t) => { line(g, [500, 345, 500, 372], C.ink, 6); at(g, 500, 398, () => { bulb(g, 0, 0, 30, t > 0); }, Math.PI); }, { after: [1] }),
    P('Der Stuhl', (g) => { rod(g, [420, 435, 420, 540], C.wood, 9); rod(g, [420, 492, 484, 492], C.wood, 11); rod(g, [482, 492, 482, 540], C.wood, 9); bx(g, 424, 478, 60, 14, 6, C.blue); }, { after: [1] }),
    P('Der Ventilator', (g, t) => { rod(g, [652, 542, 652, 420], C.metalD, 7); bx(g, 630, 532, 44, 12, 5, C.blue); at(g, 652, 408, () => { for (let i = 0; i < 3; i++) at(g, 0, 0, () => el(g, 0, -20, 11, 21, C.yellow, 4), i * 2.094); circle(g, 0, 0, 8, C.red, 3.5); }, t * 14); }, { after: [2] })] },

  { name: 'die Seilbahn', sc: 'sky', snd: 'motor', decoys: [Q.ente], bg: (g) => {
    rp(g, [-40, 640, 4, -40, 420, 10, 150, 300, 24, 340, 640, 4], C.metalD); poly(g, [92, 337, 150, 296, 190, 366, 168, 352, 146, 374, 122, 350], C.white, 4.5);
    rp(g, [800, 640, 4, 960, 430, 40, 1060, 290, 20, 1260, 520, 10, 1260, 640, 4], C.metalD); poly(g, [1015, 354, 1060, 298, 1112, 358, 1088, 352, 1064, 378, 1040, 350], C.white, 4.5);
  }, parts: [
    P('Die Talstation', (g) => { rod(g, [250, 210, 250, 500], C.metal, 16); rod(g, [215, 500, 285, 500], C.metalD, 14); rod(g, [250, 300, 215, 500], C.metal, 9); rod(g, [250, 300, 285, 500], C.metal, 9); }),
    P('Das Antriebsrad', (g, t) => { circle(g, 250, 205, 46, C.red, 6); at(g, 250, 205, () => { for (let i = 0; i < 5; i++) line(g, [0, 0, Math.cos(i * 1.257) * 36, Math.sin(i * 1.257) * 36], C.cream, 8); }, t * 4); circle(g, 250, 205, 12, C.yellow); }, { after: [0] }),
    P('Die Bergstation', (g) => { rod(g, [960, 210, 960, 455], C.metal, 16); rod(g, [915, 455, 1005, 455], C.metalD, 14); rod(g, [960, 330, 990, 455], C.metal, 9); }),
    P('Die Umlenkrolle', (g, t) => { circle(g, 960, 205, 34, C.blue, 6); at(g, 960, 205, () => { for (let i = 0; i < 3; i++) circle(g, Math.cos(i * 2.1) * 20, Math.sin(i * 2.1) * 20, 6, C.cream, 0); }, t * 5.4); circle(g, 960, 205, 10, C.yellow, 4); }, { after: [2] }),
    P('Das Seil', (g) => { g.beginPath(); g.moveTo(250, 159); g.quadraticCurveTo(610, 190, 960, 171); ink(g, null, 9); g.beginPath(); g.moveTo(250, 251); g.quadraticCurveTo(610, 270, 960, 239); ink(g, null, 9); }, { after: [1, 3] }),
    P('Die Aufhängung', (g) => { rod(g, [605, 188, 605, 330], C.metal, 11); circle(g, 580, 176, 17, C.yellow); circle(g, 630, 176, 17, C.yellow); rod(g, [580, 180, 630, 180], C.metalD, 7); }, { after: [4], mv: (t) => [osc(t, 1.1, 170), 0, osc(t, 2.6, 0.05)], pv: [605, 185] }),
    P('Die Gondel', (g) => { bx(g, 505, 318, 200, 22, 10, C.redD); rp(g, [512, 336, 6, 698, 336, 6, 712, 400, 20, 690, 505, 32, 520, 505, 32, 498, 400, 20], C.red, 6); wr(g, 522, 352, 48, 72, 10); wr(g, 640, 352, 48, 72, 10); box(g, 580, 346, 50, 148, 8, C.redD); hl(g, [530, 470, 560, 488]); }, { on: 5 }),
    P('Die Tür', (g) => { bx(g, 578, 344, 54, 152, 8, C.yellow); wr(g, 589, 358, 32, 62, 6); circle(g, 620, 446, 5, C.ink, 0); }, { on: 5, after: [6] })] },
];
