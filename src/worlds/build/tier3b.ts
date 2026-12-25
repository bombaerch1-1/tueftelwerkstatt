import type { G } from '../../core/types';
import { C, at, box, circle, gear, ink, line, poly, star } from '../../core/art';
import { GL, P, beacon, bolts, bx, el, flame, flow, hl, jet, ladder, lamp, osc, rod, rp, spin, spoke, steam, sw, to, vents, wh, win, wr, type Model } from './kit';
import { arch } from './tier1';
import { Q } from './tier3a';

const bump = (t: number) => [0, -Math.abs(Math.sin(t * 9)) * 4];
/** Kolben-Kurbel-Mechanik: Winkel -> Kolbenhub (Motor). */
const ENG = [{ x: 510, o: 0 }, { x: 690, o: Math.PI }], CY = 480, CR = 34, ROD = 130, W = 7;
const crank = (t: number, o: number) => { const a = t * W + o - 0.7; return { x: Math.cos(a) * CR, y: Math.sin(a) * CR }; };
const lift = (t: number, o: number) => { const c = crank(t, o); return CY + c.y - Math.sqrt(ROD * ROD - c.x * c.x); };

export const T3B: Model[] = [
  { name: 'den Mähdrescher', sc: 'grass', go: [150, 0], mv: (t) => [osc(t, 30, 1.5), -Math.abs(Math.sin(t * 7)) * 5], snd: 'motor', decoys: [Q.schluessel], front: (g, t) => { jet(g, 325, 205, -150, 20, t, C.yellow, 9, 0.8, 14); }, back: (g, t) => { for (let i = 0; i < 9; i++) { const x = 1000 + i * 26 + osc(t, 3 + i * 0.1, 3); line(g, [x, 580, x + 4, 470], C.yellowD, 6); el(g, x + 6, 462, 9, 20, C.yellow, 3.5, 0.15); } }, parts: [
    P('Das Auswurfrohr', (g) => { rod(g, [540, 300, 540, 200, 345, 185], C.metalD, 20); rp(g, [318, 170, 6, 352, 166, 6, 352, 206, 6, 316, 216, 6], C.orange); }),
    P('Der Korntank', (g) => { rp(g, [375, 215, 8, 640, 215, 8, 610, 300, 8, 405, 300, 8], C.metal); hl(g, [410, 240, 600, 240]); }),
    P('Das Korn', (g) => { g.beginPath(); g.moveTo(384, 226); g.quadraticCurveTo(508, 158, 632, 226); g.closePath(); ink(g, C.yellow); for (let i = 0; i < 6; i++) el(g, 442 + i * 27, 211 - (i % 2) * 8, 7, 4, C.yellowD, 0, 0.5); }, { after: [1] }),
    P('Die Kabine', (g) => { rp(g, [640, 345, 8, 640, 195, 16, 775, 195, 16, 810, 345, 8], C.red); win(g, [662, 218, 10, 756, 218, 10, 783, 330, 6, 662, 330, 6]); bx(g, 628, 176, 160, 26, 12, C.dark); }),
    P('Das Heck', (g) => { rp(g, [275, 330, 26, 330, 285, 16, 528, 285, 6, 528, 482, 6, 330, 482, 30, 275, 420, 16], C.red, 6); poly(g, [280, 380, 524, 380, 524, 402, 280, 402], C.cream, 4); vents(g, 320, 315, 90, 3, 15, C.redD); hl(g, [350, 298, 505, 298]); }),
    P('Der Motorraum', (g, t) => { rp(g, [516, 285, 6, 650, 285, 8, 660, 330, 8, 830, 330, 14, 850, 440, 16, 790, 482, 14, 516, 482, 6], C.red, 6); poly(g, [520, 380, 838, 380, 843, 402, 520, 402], C.cream, 4); hl(g, [535, 298, 635, 298]); lamp(g, 826, 355, 14, t > 0); arch(g, 700, 478, 100); }),
    P('Der Einzug', (g) => { rp(g, [780, 420, 10, 850, 410, 10, 905, 495, 10, 870, 540, 10], C.redD); hl(g, [815, 430, 868, 505]); }),
    P('Das Schneidwerk', (g) => { rp(g, [855, 480, 10, 910, 480, 10, 1010, 548, 6, 1010, 562, 4, 850, 562, 10], C.metalD); for (let i = 0; i < 4; i++) poly(g, [930 + i * 24, 550, 950 + i * 24, 550, 958 + i * 24, 570], C.cream, 3.5); }),
    P('Die Haspel', (g) => { at(g, 950, 455, () => { for (let i = 0; i < 6; i++) { const a = i * 1.047, x = Math.cos(a) * 66, y = Math.sin(a) * 66; line(g, [0, 0, x, y], C.ink, 11); line(g, [0, 0, x, y], C.yellow, 4); circle(g, x, y, 9, C.wood, 4); } circle(g, 0, 0, 66, null, 10); circle(g, 0, 0, 66, null, 4, C.yellow); circle(g, 0, 0, 13, C.red, 4.5); }); }, { mv: spin(4), pv: [950, 455] }),
    P('Das große Rad', (g, t) => wh(g, 700, 478, 90, t * 2.4, C.yellow)),
    P('Das kleine Rad', (g, t) => wh(g, 370, 512, 56, t * 3.8, C.yellow))] },

  { name: 'den Computer', sc: 'table', snd: 'popS', decoys: [Q.banane], parts: [
    P('Der Standfuß', (g) => { rp(g, [345, 430, 4, 415, 430, 4, 425, 500, 6, 335, 500, 6], C.metalD); bx(g, 275, 494, 210, 22, 10, C.metal); }),
    P('Der Bildschirm', (g, t) => { bx(g, 140, 175, 480, 268, 22, C.metal, 6); box(g, 162, 197, 436, 212, 12, t ? C.sky : C.dark); if (t) { const k = to(t, 0.4); poly(g, [166, 405, 166, 370, 300, 330, 430, 372, 594, 340, 594, 405], C.green, 0); circle(g, 540, 240, 22, C.yellow, 4); at(g, 260 + ((t * 170) % 270), 355, () => { bx(g, -34, -40, 68, 26, 8, C.red, 4); bx(g, -20, -60, 38, 24, 8, C.red, 4); circle(g, -18, -12, 11, C.dark, 3.5); circle(g, 18, -12, 11, C.dark, 3.5); }, 0, k); } else line(g, [200, 300, 270, 225], 'rgba(255,255,255,.25)', 14); circle(g, 380, 426, 6, t ? C.green : C.red, 3); }),
    P('Die Tastatur', (g, t) => { rp(g, [150, 526, 8, 530, 526, 8, 548, 582, 10, 132, 582, 10], C.cream); for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) box(g, 160 + i * 30.5 - r * 4, 533 + r * 15 + (t && Math.floor(t * 9) % 12 === (i * 5 + r) % 12 ? 3 : 0), 24, 10, 3, (i + r) % 5 ? C.metal : C.yellow, 0); }),
    P('Die Maus', (g) => { g.beginPath(); g.moveTo(590, 578); g.quadraticCurveTo(582, 534, 625, 532); g.quadraticCurveTo(668, 536, 672, 578); g.closePath(); ink(g, C.cream); line(g, [626, 534, 626, 552], C.ink, 4); circle(g, 626, 550, 5, C.red, 3); }, { mv: (t) => [osc(t, 5, 14), 0] }),
    P('Das Gehäuse', (g) => { bx(g, 700, 150, 330, 410, 20, C.blue, 6); box(g, 722, 172, 286, 366, 12, C.dark); for (const x of [725, 965]) box(g, x, 556, 40, 16, 4, C.ink, 0); }),
    P('Die Platine', (g, t) => { bx(g, 736, 186, 170, 218, 8, C.green); for (const [x, y] of [[752, 330], [752, 350], [752, 370]]) box(g, x, y, 90, 11, 3, C.greenD, 3); line(g, [860, 200, 860, 390], C.yellow, 3.5); line(g, [875, 200, 875, 390], C.yellow, 3.5); box(g, 752, 204, 86, 86, 8, C.metal, 4); if (t) flow(g, [860, 200, 860, 390], t, C.glow, 4, 5); bolts(g, 893, 200, 893, 390); }, { after: [4] }),
    P('Der Lüfter', (g, t) => { box(g, 757, 209, 76, 76, 10, C.cream, 4.5); circle(g, 795, 247, 32, C.metalD, 4); for (let i = 0; i < 5; i++) at(g, 795, 247, () => el(g, 0, -16, 8, 14, C.red, 3, 0.5), i * 1.257 + t * 16); circle(g, 795, 247, 9, C.yellow, 3.5); }, { after: [5] }),
    P('Das Netzteil', (g) => { bx(g, 736, 424, 128, 100, 8, C.yellow); vents(g, 752, 446, 40, 4, 16); poly(g, [832, 440, 812, 474, 826, 474, 818, 504, 846, 464, 831, 464], C.red, 3.5); }, { after: [4] }),
    P('Die Festplatte', (g, t) => { bx(g, 884, 424, 108, 100, 8, C.metal); circle(g, 932, 474, 34, C.cream, 4); at(g, 932, 474, () => line(g, [0, -14, 0, -26], C.metalD, 6), t * 12); circle(g, 932, 474, 9, C.metalD, 3.5); rod(g, [976, 508, 948, 480], C.red, 5); }, { after: [4] })] },

  { name: 'das Elektroauto', sc: 'road', go: [440, 0], mv: bump, snd: 'power', decoys: [Q.fisch], front: (g, t) => { flow(g, [345, 412, 430, 412, 470, 470], t, C.glow, 3); flow(g, [690, 455, 740, 425, 790, 425], t, C.glow, 3); }, parts: [
    P('Das Dach', (g) => { rp(g, [418, 366, 8, 500, 222, 70, 690, 222, 80, 790, 366, 8], C.green, 6); win(g, [505, 252, 30, 590, 252, 8, 590, 345, 8, 440, 345, 12]); win(g, [612, 252, 8, 688, 252, 36, 752, 345, 10, 612, 345, 8]); hl(g, [520, 234, 680, 234]); }),
    P('Das Heck', (g) => { rp(g, [278, 512, 14, 278, 380, 40, 395, 354, 40, 606, 354, 4, 606, 512, 4], C.greenD, 6); rp(g, [315, 495, 10, 315, 398, 26, 420, 377, 20, 588, 377, 6, 588, 495, 6], C.paper, 4.5); box(g, 276, 405, 17, 30, 6, C.red, 4); }),
    P('Die Front', (g, t) => { rp(g, [600, 512, 4, 600, 354, 4, 800, 354, 40, 925, 385, 50, 925, 512, 16], C.green, 6); rp(g, [618, 495, 6, 618, 377, 6, 770, 377, 20, 885, 402, 26, 885, 495, 10], C.paper, 4.5); lamp(g, 908, 412, 16, t > 0); }),
    P('Das Kabel', (g) => { rod(g, [312, 412, 430, 412, 474, 468, 690, 468, 730, 420, 790, 420], C.red, 7); }, { after: [1, 2] }),
    P('Die Batterie', (g, t) => { bx(g, 470, 440, 222, 56, 10, C.yellow); for (let i = 0; i < 5; i++) box(g, 484 + i * 40, 452, 32, 32, 5, t && Math.floor(t * 6) % 5 === i ? C.glow : C.green, 4); }, { after: [1, 2] }),
    P('Der Elektromotor', (g, t) => { bx(g, 765, 392, 96, 54, 14, C.metalD); for (let i = 0; i < 3; i++) line(g, [782 + i * 13, 402, 782 + i * 13, 436], C.orange, 7); circle(g, 846, 419, 15, C.red, 4); at(g, 846, 419, () => line(g, [-8, 0, 8, 0], C.cream, 4), t * 12); }, { after: [1, 2] }),
    P('Der Ladestecker', (g) => { rod(g, [250, 412, 200, 430, 160, 520, 120, 540], C.dark, 9); bx(g, 236, 392, 48, 40, 9, C.orange); line(g, [288, 402, 298, 402], C.ink, 7); line(g, [288, 422, 298, 422], C.ink, 7); }, { after: [1], mv: (t) => [-190 * to(t, 0.5), 0] }),
    P('Der Sitz', (g) => { rp(g, [545, 330, 12, 580, 330, 12, 586, 395, 8, 660, 395, 12, 660, 428, 10, 550, 428, 14], C.blue); }, { after: [1, 2] }),
    ...[395, 808].map((x) => P('Das Rad', (g, t) => { circle(g, x, 508, 70, C.ink, 0); wh(g, x, 508, 58, t * 7, C.mint); }, { k: 'w' }))] },

  { name: 'den Aufzug', sc: 'table', snd: 'bell', decoys: [Q.magnet, Q.blume], parts: [
    P('Der Schacht', (g) => { bx(g, 380, 226, 440, 344, 12, C.wood, 6); box(g, 405, 240, 390, 316, 6, C.dark); for (const x of [470, 670]) line(g, [x, 244, x, 552], C.metalD, 6); }),
    P('Der Maschinenraum', (g) => { bx(g, 372, 134, 456, 104, 14, C.woodD, 6); box(g, 400, 152, 400, 74, 6, C.paper); }),
    P('Der Motor', (g) => { bx(g, 420, 168, 92, 50, 10, C.green); vents(g, 434, 184, 34, 2, 14); rod(g, [512, 194, 572, 194], C.metal, 9); }, { after: [1] }),
    P('Die Seilscheibe', (g, t) => { circle(g, 640, 218, 66, C.yellow, 5); at(g, 640, 218, () => { for (let i = 0; i < 6; i++) circle(g, Math.cos(i * 1.047) * 40, Math.sin(i * 1.047) * 40, 10, C.yellowD, 3.5); }, t ? Math.sin(t * 1.9) * 2 : 0); circle(g, 640, 218, 16, C.red); }, { after: [0, 1] }),
    P('Das Seil', (g, t) => { const u = 100 * sw(t, 1.9); for (const [c, w] of [[C.ink, 14], [C.metal, 6]] as const) { g.beginPath(); g.moveTo(570, 345 - u); g.lineTo(570, 218); g.arc(640, 218, 70, Math.PI, 0); g.lineTo(710, 262 + u); ink(g, null, w, c); } }, { after: [3] }),
    P('Das Gegengewicht', (g) => { bx(g, 682, 258, 56, 112, 8, C.metalD); line(g, [688, 295, 732, 295], C.ink, 4); line(g, [688, 332, 732, 332], C.ink, 4); }, { after: [4], mv: (t) => [0, 100 * sw(t, 1.9)] }),
    P('Die Kabine', (g) => { bx(g, 490, 340, 156, 206, 10, C.cream, 6); box(g, 504, 360, 128, 172, 6, C.sky, 4); }, { after: [4], mv: (t) => [0, -100 * sw(t, 1.9)] }),
    P('Der Fahrgast', (g, t) => at(g, 568, 500, () => { bx(g, -30, -50, 60, 60, 12, C.red, 4); bx(g, -34, -108, 68, 54, 16, C.cream, 4); face2(g, 0, -86, t); for (const d of [-1, 1]) line(g, [d * 14, 12, d * 14, 28], C.ink, 10); }), { on: 6, after: [6] }),
    P('Die Türen', (g, t) => { const k = t ? 1 - 0.62 * to(t, 0.5) : 1; for (const d of [-1, 1]) { const w = 62 * k; bx(g, d < 0 ? 505 : 631 - w, 358, w, 176, 5, C.metal); if (k > 0.6) wr(g, d < 0 ? 519 : 580, 380, 36, 62, 6); } }, { after: [7], on: 6 }),
    P('Die Knöpfe', (g, t) => { bx(g, 850, 335, 76, 128, 14, C.metal); poly(g, [888, 352, 912, 386, 864, 386], t ? C.glow : C.green, 4.5); poly(g, [888, 446, 912, 412, 864, 412], C.orange, 4.5); })] },

  { name: 'den Hydraulikarm', sc: 'table', snd: 'whoosh', decoys: [Q.zahnrad, Q.socke], front: (g, t) => { flow(g, [330, 440, 330, 400, 470, 400, 520, 430], t, C.waterL, 4); }, parts: [
    P('Der Schlauch', (g) => { rod(g, [318, 450, 318, 395, 440, 395, 530, 455], C.water, 9); }),
    P('Die Pumpe', (g) => { bx(g, 230, 440, 170, 118, 14, C.green, 6); circle(g, 290, 498, 34, C.cream); line(g, [290, 498, 306, 478], C.red, 6); vents(g, 340, 474, 40, 4, 16); bx(g, 245, 424, 50, 20, 6, C.metalD); }),
    P('Der Sockel', (g) => { rp(g, [470, 562, 10, 500, 480, 18, 560, 455, 14, 575, 420, 20, 640, 420, 20, 655, 480, 14, 715, 562, 10], C.dark, 6); bx(g, 445, 548, 295, 24, 8, C.metalD); bolts(g, 470, 560, 715, 560); }),
    P('Der dicke Zylinder', (g) => { rod(g, [525, 470, 516, 380], C.metalD, 27); rod(g, [516, 372, 522, 300], C.metal, 13); circle(g, 525, 472, 14, C.cream, 4.5); circle(g, 522, 296, 12, C.cream, 4.5); }, { mv: (t) => [0, 5 * sw(t, 3), 0.1 * sw(t, 3)], pv: [525, 470] }),
    P('Der lange Arm', (g) => { rp(g, [582, 450, 26, 505, 296, 24, 540, 205, 26, 590, 215, 20, 575, 290, 14, 636, 432, 26], C.yellow, 6); hl(g, [535, 300, 592, 420]); circle(g, 608, 440, 16, C.cream, 4.5); circle(g, 563, 225, 13, C.cream, 4.5); }, { mv: (t) => [0, 0, 0.16 * sw(t, 3)], pv: [608, 440] }),
    P('Der kurze Arm', (g) => { rp(g, [535, 205, 22, 555, 188, 16, 850, 210, 20, 858, 246, 18, 570, 256, 20], C.orange, 6); hl(g, [575, 202, 830, 220]); circle(g, 563, 225, 14, C.cream, 4.5); circle(g, 838, 230, 12, C.cream, 4.5); }, { on: 4, mv: (t) => [0, 0, 0.3 * sw(t, 3)], pv: [563, 225] }),
    P('Der dünne Zylinder', (g) => { rod(g, [596, 350, 652, 295], C.metalD, 18); rod(g, [656, 290, 708, 244], C.metal, 9); circle(g, 594, 352, 11, C.cream, 4); circle(g, 710, 242, 10, C.cream, 4); }, { on: 4, mv: (t) => [0, 0, 0.12 * sw(t, 3)], pv: [596, 350] }),
    P('Der Greifer', (g) => { rod(g, [838, 230, 838, 285], C.metalD, 15); bx(g, 800, 278, 76, 30, 10, C.red); for (const d of [-1, 1]) rod(g, [838 + d * 26, 304, 838 + d * 52, 345, 838 + d * 22, 385], C.red, 12); }, { on: 5, mv: (t) => [0, 0, -0.46 * sw(t, 3)], pv: [838, 230] })], back: (g) => { bx(g, 850, 490, 78, 66, 8, C.blue); star(g, 889, 523, 18, C.yellow, 4); } },

  { name: 'den Motor', sc: 'table', snd: 'motor', decoys: [Q.loeffel, Q.zahnrad], parts: [
    P('Die Ölwanne', (g) => { rp(g, [405, 400, 10, 795, 400, 10, 832, 440, 20, 832, 554, 20, 368, 554, 20, 368, 440, 20], C.blue, 6); box(g, 395, 418, 410, 118, 26, C.dark); hl(g, [390, 546, 800, 546], 5); }),
    P('Der Zylinderblock', (g) => { rp(g, [400, 205, 12, 800, 205, 12, 800, 414, 6, 400, 414, 6], C.metal, 6); for (const { x } of ENG) box(g, x - 62, 222, 124, 192, 6, C.dark); for (let i = 0; i < 5; i++) { line(g, [410, 240 + i * 28, 435, 240 + i * 28], C.metalD, 7); line(g, [765, 240 + i * 28, 790, 240 + i * 28], C.metalD, 7); } }),
    P('Die Kurbelwelle', (g, t) => { rod(g, [385, CY, 815, CY], C.metalD, 15); for (const { x, o } of ENG) { const c = crank(t, o); circle(g, x, CY, 46, C.yellow); circle(g, x + c.x, CY + c.y, 15, C.cream, 4.5); circle(g, x, CY, 9, C.ink, 0); } }, { after: [0] }),
    ...ENG.map(({ x, o }) => P('Der Kolben', (g, t) => { const c = crank(t, o), y = lift(t, o); rod(g, [x, y, x + c.x, CY + c.y], C.metalD, 14); circle(g, x + c.x, CY + c.y, 17, C.metalD, 4.5); circle(g, x + c.x, CY + c.y, 7, C.cream, 3); bx(g, x - 54, y - 40, 108, 66, 8, C.red); line(g, [x - 50, y - 24, x + 50, y - 24], C.ink, 4); line(g, [x - 50, y - 12, x + 50, y - 12], C.ink, 4); circle(g, x, y + 6, 10, C.cream, 4); }, { after: [1, 2], k: `k${o}` })),
    ...ENG.map(({ x, o }) => P('Die Zündkerze', (g, t) => { const s = t > 0 && Math.sin(t * W + o - 0.7) < -0.8; if (s) { circle(g, x, 252, 42, 'rgba(255,243,168,.7)', 0); star(g, x, 248, 30, C.orange, 3, t); } rod(g, [x, 205, x, 240], C.metal, 8); bx(g, x - 20, 188, 40, 24, 4, C.metalD); bx(g, x - 13, 152, 26, 40, 6, C.cream); box(g, x - 8, 140, 16, 14, 4, C.metal, 4); }, { after: [1], k: 'z' })),
    P('Das Schwungrad', (g) => { gear(g, 868, CY, 76, 18, 0, C.blue, 5, 11); for (let i = 0; i < 4; i++) circle(g, 868 + Math.cos(i * 1.571 + 0.7) * 38, CY + Math.sin(i * 1.571 + 0.7) * 38, 10, C.blueD, 3.5); }, { after: [2], mv: spin(W), pv: [868, CY] }),
    P('Der Auspuff', (g, t) => { if (t) steam(g, 215, 505, t, -110, 40, 0.9, '131,153,165'); rod(g, [410, 300, 330, 300, 300, 330, 300, 470, 270, 505, 220, 505], C.orange, 20); }, { after: [1] })] },

  { name: 'das Uhrwerk', sc: 'wall', snd: 'click', decoys: [Q.rad, Q.schluessel], parts: [
    P('Das Gehäuse', (g) => { rp(g, [410, 260, 6, 600, 146, 10, 790, 260, 6, 770, 500, 10, 430, 500, 10], C.wood, 6); for (const x of [452, 748]) line(g, [x, 470, x, 486], C.woodD, 6); circle(g, 600, 345, 120, C.woodD, 4); }),
    P('Das Dach', (g) => { poly(g, [378, 270, 600, 134, 822, 270, 804, 300, 600, 176, 396, 300], C.redD); hl(g, [420, 262, 580, 164]); }),
    P('Das Zifferblatt', (g) => { circle(g, 600, 345, 138, C.cream, 6); circle(g, 600, 345, 122, C.paper, 3); for (let i = 0; i < 12; i++) { const a = i * 0.5236; circle(g, 600 + Math.cos(a) * 130, 345 + Math.sin(a) * 130, i % 3 ? 4 : 7, i % 3 ? C.metalD : C.red, 0); } }, { after: [0] }),
    P('Das große Zahnrad', (g) => { gear(g, 555, 370, 66, 16, 0, C.yellow, 5, 11); for (let i = 0; i < 4; i++) circle(g, 555 + Math.cos(i * 1.571) * 34, 370 + Math.sin(i * 1.571) * 34, 9, C.yellowD, 3); }, { after: [2], mv: spin(1.2), pv: [555, 370] }),
    P('Das mittlere Zahnrad', (g) => gear(g, 652, 330, 46, 11, 0.12, C.red, 5, 10), { after: [2], mv: spin(-1.74), pv: [652, 330] }),
    P('Das kleine Zahnrad', (g) => gear(g, 594, 282, 32, 8, 0.2, C.blue, 5, 9), { after: [2], mv: spin(2.4), pv: [594, 282] }),
    P('Der kleine Zeiger', (g) => { rod(g, [600, 345, 655, 380], C.dark, 11); poly(g, [648, 362, 676, 394, 636, 386], C.dark, 4); circle(g, 600, 345, 12, C.dark, 4); }, { after: [3, 4, 5], mv: spin(0.5), pv: [600, 345] }),
    P('Der große Zeiger', (g) => { rod(g, [600, 345, 600, 262], C.dark, 9); poly(g, [584, 268, 600, 228, 616, 268], C.dark, 4); circle(g, 600, 345, 15, C.yellow); }, { after: [6], mv: spin(6), pv: [600, 345] }),
    P('Das Pendel', (g) => { rod(g, [600, 500, 600, 560], C.metal, 8); circle(g, 600, 572, 24, C.yellow); hl(g, [590, 566, 596, 560], 5); }, { mv: (t) => [0, 0, osc(t, 5, 0.42)], pv: [600, 480] }),
    P('Der Vogel', (g, t) => { rod(g, [768, 420, 830, 420], C.metalD, 9); el(g, 852, 402, 36, 28, C.blue); el(g, 838, 402, 18, 12, C.blueD, 4, 0.5); circle(g, 876, 372, 23, C.blue); poly(g, [894, 364, 926, t && t % 0.8 < 0.4 ? 362 : 372, 894, 380], C.orange, 4.5); circle(g, 881, 366, 5, C.ink, 0); }, { mv: (t) => [18 * sw(t, 7.8), 0, 0] })] },

  { name: 'den Drehleiterwagen', sc: 'road', snd: 'splash', decoys: [Q.fisch], parts: [
    P('Das Fahrgestell', (g) => { rp(g, [216, 492, 10, 216, 446, 8, 706, 446, 6, 706, 492, 8], C.dark, 6); arch(g, 345, 494, 62); arch(g, 490, 494, 62); }),
    P('Der Gerätekasten', (g) => { rp(g, [220, 452, 6, 220, 392, 12, 700, 392, 6, 700, 452, 6], C.red, 6); hl(g, [240, 403, 680, 403]); for (const x of [240, 430, 580]) { bx(g, x, 412, 96, 30, 5, C.metal, 4); line(g, [x + 38, 434, x + 58, 434], C.ink, 4); } }),
    P('Das Blaulicht', (g, t) => beacon(g, 800, 292, 28, t)),
    P('Die Fahrerkabine', (g, t) => { rp(g, [705, 492, 8, 705, 290, 22, 880, 290, 26, 915, 390, 16, 928, 492, 14], C.red, 6); win(g, [728, 314, 10, 780, 314, 6, 780, 390, 6, 728, 390, 6]); win(g, [798, 314, 6, 865, 314, 16, 892, 390, 8, 798, 390, 6]); poly(g, [708, 442, 920, 442, 922, 460, 708, 460], C.cream, 4); arch(g, 810, 494, 66); lamp(g, 908, 420, 13, t > 0); bx(g, 895, 472, 50, 26, 7, C.metal); }),
    P('Der Drehkranz', (g) => { bx(g, 270, 382, 150, 24, 8, C.metalD); rp(g, [300, 384, 6, 312, 320, 14, 378, 320, 14, 392, 384, 6], C.yellow); circle(g, 345, 338, 14, C.cream, 4.5); }),
    P('Die lange Leiter', (g) => { ladder(g, 335, 325, 735, 235, 44, C.metal, 10); }, { after: [4], mv: (t) => [0, 0, -0.03 * to(t, 0.8)], pv: [345, 338] }),
    P('Die kurze Leiter', (g) => { ladder(g, 640, 254, 890, 198, 26, C.yellow, 8); }, { on: 5, after: [5], mv: (t) => [70 * to(t, 1), -16 * to(t, 1)] }),
    P('Der Rettungskorb', (g, t) => { if (t > 0.5) jet(g, 985, 185, 330, -60, t - 0.5, C.water, 11, 0.9, 18); rp(g, [885, 172, 6, 985, 172, 6, 978, 238, 10, 892, 238, 10], C.orange); line(g, [890, 196, 980, 196], C.ink, 4); line(g, [918, 176, 918, 232], C.ink, 4); line(g, [950, 176, 950, 232], C.ink, 4); bx(g, 962, 176, 34, 18, 5, C.metalD); }, { on: 6, after: [6], mv: (t) => [0, 0, 0.03 * to(t, 0.8)] }),
    ...[345, 490, 810].map((x) => P('Das Rad', (g) => wh(g, x, 505, 54, 0, C.yellow), { k: 'w' }))] },

  { name: 'die Dampflok', sc: 'rail', go: [340, 0], mv: (t) => [osc(t, 14, 2), -Math.abs(Math.sin(t * 12)) * 3], snd: 'whoosh', decoys: [Q.ente], front: (g, t) => { const a = t * 6; rod(g, [440 + Math.cos(a) * 30, 505 + Math.sin(a) * 30, 700 + Math.cos(a) * 30, 505 + Math.sin(a) * 30], C.metal, 10); rod(g, [570 + Math.cos(a) * 30, 505 + Math.sin(a) * 30, 850, 478], C.metalD, 8); for (let i = 0; i < 7; i++) { const u = (t * 0.9 + i / 7) % 1; circle(g, 545 + ((i * 67) % 250), 385 - u * 62, 6 + (i % 3) * 3, GL, 3, C.white); } }, parts: [
    P('Das Fahrgestell', (g) => { bx(g, 230, 440, 720, 42, 8, C.dark, 6); bolts(g, 262, 461, 505, 461, 635, 461, 900, 461); }),
    P('Der Schienenräumer', (g) => { poly(g, [912, 476, 1016, 556, 912, 556], C.red); for (const [x, y] of [[936, 506], [960, 524], [984, 540]]) line(g, [x, y, x, 548], C.redD, 6); }, { after: [0] }),
    P('Das Führerhaus', (g) => { rp(g, [255, 444, 6, 255, 196, 6, 430, 196, 6, 430, 444, 6], C.red, 6); wr(g, 288, 232, 108, 84, 10); star(g, 342, 380, 26, C.yellow, 4); }, { after: [0] }),
    P('Das Dach', (g) => { g.beginPath(); g.moveTo(224, 206); g.quadraticCurveTo(342, 138, 462, 206); g.closePath(); ink(g, C.redD); hl(g, [290, 184, 390, 182]); }),
    P('Der Kessel', (g) => { bx(g, 428, 268, 400, 178, 30, C.green, 6); box(g, 452, 292, 362, 130, 14, C.cream); box(g, 534, 322, 274, 94, 6, C.waterL, 0); box(g, 452, 292, 362, 130, 14, null as unknown as string); hl(g, [460, 280, 800, 280]); }, { after: [0] }),
    P('Die Rauchkammer', (g) => { bx(g, 816, 262, 92, 188, 26, C.dark, 6); hl(g, [836, 276, 884, 276]); bolts(g, 834, 300, 890, 300, 834, 412, 890, 412); }, { after: [0] }),
    P('Das Feuer', (g, t) => { bx(g, 458, 336, 76, 80, 8, C.dark); at(g, 496, 410, () => flame(g, 0, 0, 40, 56, t || 0.1), Math.PI); }, { after: [4] }),
    P('Die Heizrohre', (g, t) => { for (const y of [350, 374, 398]) { rod(g, [540, y, 804, y], C.orange, 9); if (t) flow(g, [540, y, 804, y], t + y, C.glow, 3, 5); } }, { after: [4] }),
    P('Der Dampfdom', (g) => { g.beginPath(); g.moveTo(580, 272); g.lineTo(580, 236); g.quadraticCurveTo(630, 176, 680, 236); g.lineTo(680, 272); g.closePath(); ink(g, C.yellow); hl(g, [602, 232, 624, 214]); bx(g, 568, 262, 124, 16, 6, C.yellowD); }),
    P('Der Schornstein', (g, t) => { if (t) steam(g, 860, 165, t, -210, 60, 1.3); rp(g, [836, 272, 3, 836, 225, 3, 812, 180, 8, 908, 180, 8, 884, 225, 3, 884, 272, 3], C.dark); bx(g, 804, 166, 112, 24, 10, C.red); }),
    P('Die Laterne', (g, t) => { bx(g, 900, 318, 26, 50, 6, C.metalD); lamp(g, 934, 342, 28, t > 0); }),
    ...[440, 570, 700].map((x) => P('Das Rad', (g, t) => spoke(g, x, 505, 58, t * 6, 8, C.red, 13, 8), { k: 'w', after: [0] }))] },
];
function face2(g: G, x: number, y: number, t: number) { for (const d of [-1, 1]) { g.fillStyle = C.ink; g.beginPath(); g.ellipse(x + d * 14, y, 5, t % 2 > 1.85 ? 1 : 7, 0, 0, 7); g.fill(); } g.beginPath(); g.arc(x, y + 6, 10, 0.3, Math.PI - 0.3); ink(g, null, 4); }
