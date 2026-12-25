import type { G } from '../../core/types';
import { C, at, box, circle, ink, line, poly, star } from '../../core/art';
import { P, amp, beacon, beam, bolts, bx, el, flame, hl, jet, ladder, lamp, osc, port, rod, rp, sh, spin, spoke, steam, sw, to, vents, wh, win, wr, type Model } from './kit';

/** Dunkler Radkasten (Halbkreis). */
export const arch = (g: G, x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.closePath(); ink(g, C.ink, 4); };
const wheel = (x: number, y: number, r: number, c: string = C.red, n = 'Das Rad') => P(n, (g, t) => wh(g, x, y, r, t * 7, c), { k: `w${r}` });
const bump = (t: number) => [0, -Math.abs(Math.sin(t * 9)) * 5];
const sail = (g: G) => { rod(g, [0, 0, 0, -150], C.wood, 9); poly(g, [8, -48, 8, -150, 50, -150, 50, -48], C.cream, 5); for (let i = 1; i < 4; i++) line(g, [8, -48 - i * 26, 50, -48 - i * 26], C.woodD, 4); line(g, [29, -48, 29, -150], C.woodD, 4); };

export const T1: Model[] = [
  { name: 'das Auto', sc: 'road', go: [420, 0], mv: bump, snd: 'motor', parts: [
    P('Das Auto', (g, t) => {
      if (t) steam(g, 270, 505, t, -120, 40, 0.6);
      bx(g, 268, 482, 40, 22, 8, C.metal); bx(g, 892, 482, 44, 22, 8, C.metal);
      rp(g, [290, 505, 16, 290, 392, 56, 410, 372, 50, 480, 250, 60, 700, 250, 70, 790, 372, 40, 915, 392, 60, 915, 505, 18], C.red); sh(g, [294, 470, 911, 470, 911, 500, 294, 500]);
      win(g, [495, 285, 26, 590, 285, 8, 590, 370, 8, 445, 370, 14]); win(g, [612, 285, 8, 690, 285, 30, 752, 370, 14, 612, 370, 8]);
      line(g, [601, 385, 601, 480], C.redD, 5); box(g, 625, 400, 40, 12, 6, C.cream, 4); hl(g, [325, 402, 420, 392]); hl(g, [500, 264, 680, 264]);
      arch(g, 405, 505, 74); arch(g, 795, 505, 74); lamp(g, 896, 432, 17, t > 0); box(g, 288, 420, 18, 34, 7, C.orange, 4);
    }), wheel(405, 502, 60, C.yellow), wheel(795, 502, 60, C.yellow)] },

  { name: 'die Rakete', sc: 'sky', go: [0, 700], mv: (t) => [osc(t, 40, 3), -14 * to(t, 0.9)], snd: 'rocket', parts: [
    P('Der Antrieb', (g, t) => {
      if (t) { flame(g, 600, 555, 90, 190, t); }
      for (const d of [-1, 1]) at(g, 600, 0, () => { g.beginPath(); g.moveTo(60, 400); g.quadraticCurveTo(160, 430, 165, 555); g.quadraticCurveTo(120, 510, 60, 510); g.closePath(); ink(g, C.red); hl(g, [90, 440, 130, 480]); }, 0, d, 1);
      rp(g, [555, 500, 5, 645, 500, 5, 665, 556, 8, 535, 556, 8], C.metalD); line(g, [548, 535, 652, 535], C.ink, 4);
    }),
    P('Der Rumpf', (g) => {
      g.beginPath(); g.moveTo(530, 252); g.lineTo(670, 252); g.quadraticCurveTo(705, 390, 660, 508); g.lineTo(540, 508); g.quadraticCurveTo(495, 390, 530, 252); g.closePath(); ink(g, C.cream);
      port(g, 600, 335, 42, C.sky, C.yellow); poly(g, [512, 420, 688, 420, 682, 452, 518, 452], C.blue); hl(g, [532, 290, 522, 390]); bolts(g, 552, 485, 600, 485, 648, 485);
    }),
    P('Die Spitze', (g) => { g.beginPath(); g.moveTo(524, 262); g.quadraticCurveTo(540, 175, 600, 142); g.quadraticCurveTo(660, 175, 676, 262); g.closePath(); ink(g, C.red); hl(g, [556, 235, 575, 192]); line(g, [600, 142, 600, 132], C.ink, 9); })] },

  { name: 'den Heißluftballon', sc: 'sky', go: [60, 130], mv: (t) => [osc(t, 1.7, 26), osc(t, 2.4, 9), osc(t, 1.7, 0.05)], parts: [
    P('Der Ballon', (g) => {
      const sh1 = (c: string) => { g.beginPath(); g.moveTo(-34, 442); g.quadraticCurveTo(-60, 395, -118, 345); g.arc(0, 275, 138, 2.61, 0.53); g.quadraticCurveTo(60, 395, 34, 442); g.closePath(); ink(g, c); };
      at(g, 600, 0, () => sh1(C.red)); at(g, 600, 0, () => sh1(C.yellow), 0, 0.66, 1); at(g, 600, 0, () => sh1(C.blue), 0, 0.28, 1); hl(g, [492, 245, 520, 195], 10); bx(g, 560, 434, 80, 16, 6, C.woodD);
    }),
    P('Der Brenner', (g, t) => { if (t && t % 1.4 < 0.8) at(g, 600, 462, () => flame(g, 0, 0, 30, 62, t), Math.PI); for (const d of [-1, 1]) line(g, [600 + d * 34, 450, 600 + d * 46, 512], C.ink, 5); bx(g, 562, 470, 76, 26, 8, C.metal); box(g, 588, 456, 24, 16, 4, C.orange, 4); }),
    P('Der Korb', (g) => { rp(g, [542, 506, 6, 658, 506, 6, 646, 592, 16, 554, 592, 16], C.wood); for (let i = 0; i < 3; i++) line(g, [552 + i * 3, 528 + i * 18, 648 - i * 3, 528 + i * 18], C.woodD, 5); for (let i = 0; i < 4; i++) line(g, [570 + i * 20, 512, 572 + i * 19, 586], C.woodD, 4); bx(g, 534, 500, 132, 18, 9, C.woodD); })] },

  { name: 'die Lampe', sc: 'night', snd: 'click', parts: [
    P('Der Fuß', (g) => { g.beginPath(); g.moveTo(380, 562); g.quadraticCurveTo(385, 500, 480, 500); g.quadraticCurveTo(575, 500, 580, 562); g.closePath(); ink(g, C.red); hl(g, [410, 535, 445, 515]); circle(g, 535, 538, 13, C.yellow, 4); }),
    P('Der Arm', (g) => { rod(g, [480, 498, 400, 350], C.metal, 16); rod(g, [400, 350, 610, 205], C.metal, 16); circle(g, 400, 350, 22, C.yellow); circle(g, 480, 498, 16, C.yellow); circle(g, 610, 205, 16, C.yellow); bolts(g, 400, 350); }, { mv: (t) => [0, 0, osc(t, 3, 0.05)], pv: [480, 498] }),
    P('Der Schirm', (g, t) => { if (t) beam(g, [655, 330, 772, 268, 1010, 560, 600, 560], t % 1.2 < 0.12 ? 0.1 : 0.6); at(g, 640, 215, () => { circle(g, 0, 88, 30, t ? C.glow : C.cream); g.beginPath(); g.moveTo(-30, -20); g.quadraticCurveTo(-36, 30, -82, 82); g.lineTo(82, 82); g.quadraticCurveTo(36, 30, 30, -20); g.closePath(); ink(g, C.red); bx(g, -26, -44, 52, 28, 8, C.metal); hl(g, [-32, 30, -56, 66]); bx(g, -88, 74, 176, 16, 8, C.redD); }, -0.5); }, { on: 1 })] },

  { name: 'den Regenschirm', sc: 'sky', snd: 'splash', mv: (t) => [0, osc(t, 5, 7), osc(t, 2.5, 0.06)],
    back: (g, t) => { for (let i = 0; i < 40; i++) { const x = 60 + ((i * 173) % 1080), y = 110 + ((i * 89 + t * 620) % 500); if (Math.abs(x - 600) < 225 && y > 250) continue; line(g, [x, y, x - 5, y + 20], C.blue, 6); } },
    parts: [
      P('Der Stock', (g) => { rod(g, [600, 165, 600, 500], C.wood, 13); }),
      P('Der Griff', (g) => { for (const [c, w] of [[C.ink, 33], [C.red, 23]] as const) { g.beginPath(); g.moveTo(600, 478); g.lineTo(600, 535); g.arc(562, 535, 38, 0, Math.PI); g.lineTo(524, 522); g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = c; g.stroke(); } hl(g, [594, 485, 594, 540]); }),
      P('Der Schirm', (g) => {
        const X = [370, 485, 600, 715, 830], cl = [C.yellow, C.blue, C.yellow, C.blue];
        g.beginPath(); g.moveTo(370, 375); g.bezierCurveTo(380, 120, 820, 120, 830, 375); for (let i = 4; i > 0; i--) g.quadraticCurveTo((X[i] + X[i - 1]) / 2, 325, X[i - 1], 375); g.closePath(); ink(g, C.yellow);
        for (const i of [1, 2]) { const o = i === 1 ? -1 : 1; g.beginPath(); g.moveTo(600, 184); g.quadraticCurveTo(600 + o * 95, 220, 600 + o * 115, 375); g.quadraticCurveTo(600 + o * 58, 325, 600, 375); g.closePath(); ink(g, cl[1]); }
        for (const d of [-1, 1]) { g.beginPath(); g.moveTo(600, 184); g.quadraticCurveTo(600 + d * 95, 220, 600 + d * 115, 375); ink(g, null); } hl(g, [420, 290, 455, 240], 9); hl(g, [530, 270, 555, 225], 9); circle(g, 600, 176, 11, C.red);
      })] },

  { name: 'die Windmühle', sc: 'grass', go: [40, 0], snd: 'whoosh', parts: [
    P('Der Turm', (g) => { rp(g, [530, 270, 6, 670, 270, 6, 710, 562, 10, 490, 562, 10], C.cream); sh(g, [650, 275, 668, 275, 706, 556, 670, 556]); g.beginPath(); g.moveTo(565, 560); g.lineTo(565, 500); g.arc(600, 500, 35, Math.PI, 0); g.lineTo(635, 560); g.closePath(); ink(g, C.wood); circle(g, 622, 520, 5, C.ink, 0); wr(g, 578, 385, 44, 44, 10); for (const [x, y] of [[540, 450], [652, 440], [548, 345], [640, 350], [522, 520], [662, 520]]) line(g, [x, y, x + 18, y], C.wood, 6); }),
    P('Das Dach', (g) => { g.beginPath(); g.moveTo(512, 278); g.quadraticCurveTo(530, 172, 600, 165); g.quadraticCurveTo(670, 172, 688, 278); g.closePath(); ink(g, C.red); hl(g, [542, 250, 560, 205]); line(g, [517, 262, 683, 262], C.redD, 6); }),
    P('Die Flügel', (g) => { for (let i = 0; i < 4; i++) at(g, 600, 290, () => sail(g), i * Math.PI / 2 + 0.5); circle(g, 600, 290, 21, C.yellow); bolts(g, 600, 290); }, { mv: spin(2.6), pv: [600, 290] })] },

  { name: 'den Wecker', sc: 'table', snd: 'bell', mv: (t) => [osc(t, 46, 5), -Math.abs(Math.sin(t * 7)) * 16, osc(t, 39, 0.04)], front: (g, t) => { for (const d of [-1, 1]) spark(g, 600 + d * 190, 200, t, d); }, parts: [
    P('Die Glocken', (g, t) => { for (const d of [-1, 1]) at(g, 600 + d * 78, 205, () => { line(g, [0, 0, 0, 40], C.ink, 14); g.beginPath(); g.arc(0, 8, 58, Math.PI, 0); g.closePath(); ink(g, C.yellow); hl(g, [-34, -8, -20, -28]); circle(g, 0, -54, 9, C.red, 4); }, d * 0.5); at(g, 600, 225, () => { rod(g, [0, 0, 0, -50], C.metal, 7); bx(g, -20, -72, 40, 24, 10, C.redD); }, t ? Math.sin(t * 46) * 0.4 : 0); }),
    P('Die Uhr', (g) => { for (const d of [-1, 1]) { rod(g, [600 + d * 95, 500, 600 + d * 130, 550], C.metal, 18); circle(g, 600 + d * 130, 552, 13, C.red); } circle(g, 600, 385, 160, C.red, 6); g.beginPath(); g.arc(600, 385, 144, 3.5, 4.9); g.lineWidth = 9; g.strokeStyle = 'rgba(255,255,255,.45)'; g.stroke(); circle(g, 600, 385, 124, C.cream); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = i % 3 ? 104 : 96; line(g, [600 + Math.cos(a) * r, 385 + Math.sin(a) * r, 600 + Math.cos(a) * 111, 385 + Math.sin(a) * 111], i % 3 ? C.metalD : C.ink, i % 3 ? 6 : 10); } }),
    P('Die Zeiger', (g, t) => { at(g, 600, 385, () => { rod(g, [0, 0, 50, -34], C.blue, 11); }, t * 0.5); at(g, 600, 385, () => { rod(g, [0, 10, -22, -82], C.blue, 9); }, t * 6); circle(g, 600, 385, 13, C.yellow); }, { pv: [600, 385] })] },

  { name: 'das Segelboot', sc: 'water', go: [160, 0], mv: (t) => [0, osc(t, 2.6, 8), osc(t, 2, 0.06)], front: (g, t) => { for (let i = 0; i < 4; i++) { const a = (t + i / 4) % 1; el(g, 300 - a * 120 + i * 12, 540, 34 * (1 - a) + 4, 8, 'rgba(255,255,255,.6)', 0); } }, snd: 'splash', parts: [
    P('Der Mast', (g) => { rod(g, [600, 160, 600, 450], C.wood, 13); poly(g, [606, 152, 672, 172, 606, 192], C.red); }),
    P('Das große Segel', (g) => { g.beginPath(); g.moveTo(622, 200); g.quadraticCurveTo(800, 270, 822, 420); g.lineTo(622, 420); g.closePath(); ink(g, C.yellow); line(g, [628, 290, 766, 290], C.yellowD, 6); line(g, [628, 355, 804, 355], C.yellowD, 6); star(g, 685, 325, 26, C.red, 4); hl(g, [636, 225, 636, 405]); }, { mv: (t) => [0, 0, osc(t, 3, 0.04)], pv: [610, 420] }),
    P('Das kleine Segel', (g) => { g.beginPath(); g.moveTo(580, 220); g.quadraticCurveTo(450, 300, 410, 420); g.lineTo(580, 420); g.closePath(); ink(g, C.cream); line(g, [500, 310, 572, 310], C.metal, 6); line(g, [450, 370, 572, 370], C.metal, 6); }),
    P('Der Rumpf', (g) => { rp(g, [310, 440, 8, 905, 440, 8, 800, 556, 50, 400, 556, 50], C.red); poly(g, [326, 455, 890, 455, 871, 476, 342, 476], C.cream, 0); sh(g, [390, 525, 810, 525, 790, 552, 410, 552]); for (const x of [500, 600, 700]) port(g, x, 508, 17); hl(g, [345, 448, 860, 448], 4); })] },

  { name: 'die Taschenlampe', sc: 'night', snd: 'click', mv: (t) => [0, 0, osc(t, 2.2, 0.12)], parts: [
    P('Der Griff', (g) => { bx(g, 330, 318, 330, 94, 16, C.blue); for (let i = 0; i < 6; i++) line(g, [360 + i * 24, 376, 360 + i * 24, 398], C.blueD, 8); }),
    P('Die Kappe', (g) => { bx(g, 268, 310, 74, 110, 24, C.yellow); for (let i = 0; i < 3; i++) line(g, [292 + i * 16, 334, 292 + i * 16, 396], C.yellowD, 6); }),
    P('Der Schalter', (g, t) => { bx(g, 480, 294, 92, 36, 12, C.metalD); bx(g, t ? 526 : 488, 280, 40, 28, 9, C.red); }),
    P('Der Leuchtkopf', (g, t) => { if (t) beam(g, [800, 270, 800, 460, 1240, 640, 1240, 90], t % 0.9 < 0.1 ? 0.15 : 0.65); rp(g, [655, 318, 6, 700, 300, 10, 785, 262, 12, 785, 468, 12, 700, 430, 10, 655, 412, 6], C.yellow); sh(g, [700, 405, 782, 440, 782, 464, 700, 428]); g.beginPath(); g.ellipse(790, 365, 26, 104, 0, 0, 7); ink(g, t ? C.glow : C.sky); hl(g, [782, 320, 780, 350], 7); hl(g, [712, 316, 765, 292]); })] },

  { name: 'den Roller', sc: 'road', go: [380, 0], mv: (t) => [0, -Math.abs(Math.sin(t * 5)) * 7, -sw(t, 4) * 0.05], snd: 'whoosh', parts: [
    P('Das Trittbrett', (g) => { rp(g, [352, 505, 10, 352, 470, 26, 430, 462, 20, 470, 482, 20, 700, 482, 20, 745, 420, 16, 775, 430, 10, 735, 512, 30, 420, 512, 20], C.green); line(g, [490, 487, 690, 487], C.ink, 8); hl(g, [378, 478, 425, 472]); }),
    P('Der Lenker', (g) => { rod(g, [806, 508, 740, 225], C.metal, 17); rod(g, [694, 218, 790, 192], C.dark, 15); for (const [a, b, c, d] of [[676, 223, 712, 213], [776, 196, 812, 186]]) rod(g, [a, b, c, d], C.red, 21); bx(g, 728, 262, 48, 50, 12, C.yellow); star(g, 752, 287, 14, C.red, 3); }),
    P('Das Rad', (g, t) => wh(g, 395, 510, 50, t * 8, C.orange), { k: 'w' }), P('Das Rad', (g, t) => wh(g, 808, 510, 50, t * 8, C.orange), { k: 'w' })] },

  { name: 'den Traktor', sc: 'grass', go: [190, 0], mv: (t) => [osc(t, 30, 1.5), -Math.abs(Math.sin(t * 8)) * 7], snd: 'motor', parts: [
    P('Der Auspuff', (g, t) => { if (t) steam(g, 760, 200, t, -90, 80, 1, '131,153,165'); rod(g, [760, 340, 760, 235], C.metalD, 18); rp(g, [746, 238, 3, 746, 212, 3, 778, 200, 3, 778, 238, 3], C.metal); }),
    P('Der Traktor', (g, t) => {
      bx(g, 385, 180, 300, 28, 14, C.greenD); for (const x of [420, 640]) rod(g, [x, 208, x, 350], C.metal, 10); wr(g, 432, 214, 196, 130, 10);
      rp(g, [395, 340, 20, 650, 330, 10, 860, 330, 34, 872, 470, 16, 760, 490, 10, 440, 500, 20, 395, 460, 20], C.green); sh(g, [400, 440, 868, 440, 868, 468, 440, 494]); vents(g, 690, 372, 80, 3, 16, C.greenD); hl(g, [670, 343, 835, 343]);
      lamp(g, 852, 380, 17, t > 0); rod(g, [600, 330, 570, 290], C.ink, 3); circle(g, 566, 284, 22, null, 7); arch(g, 790, 500, 72);
    }),
    P('Das große Rad', (g, t) => { wh(g, 480, 448, 114, t * 3.2, C.yellow); }), P('Das kleine Rad', (g, t) => wh(g, 792, 502, 62, t * 5.8, C.yellow))] },

  { name: 'den Bollerwagen', sc: 'grass', go: [230, 0], mv: (t) => [0, -Math.abs(Math.sin(t * 7)) * 8, osc(t, 7, 0.012)], snd: 'boing', parts: [
    P('Die Deichsel', (g) => { rod(g, [742, 470, 930, 300], C.metal, 13); rod(g, [905, 275, 955, 325], C.red, 17); }, { mv: (t) => [0, 0, osc(t, 5, 0.08)], pv: [760, 455] }),
    P('Der Wagen', (g, t) => { const j = t ? Math.abs(Math.sin(t * 7)) * 26 : 0; circle(g, 420, 318 - j, 42, C.blue); g.beginPath(); g.arc(420, 318 - j, 26, 3.4, 4.8); ink(g, null, 7, 'rgba(255,255,255,.6)'); star(g, 540, 318 - j * 0.6, 44, C.yellow, 5, 0.2); circle(g, 658, 320 - j * 0.8, 40, C.green); line(g, [622, 312 - j * 0.8, 694, 328 - j * 0.8], C.cream, 9);
      rp(g, [330, 340, 8, 760, 340, 8, 740, 480, 10, 350, 480, 10], C.red); for (const y of [386, 432]) line(g, [338, y, 750, y], C.redD, 6); hl(g, [345, 352, 740, 352]); for (const x of [410, 675]) { bx(g, x - 12, 336, 24, 146, 5, C.wood); bolts(g, x, 362, x, 410, x, 458); } }),
    ...[430, 660].map((x) => P('Das Rad', (g, t) => spoke(g, x, 500, 60, t * 5, 8, C.wood, 12, 7), { k: 'w' }))] },

  { name: 'den Toaster', sc: 'table', snd: 'popS', parts: [
    ...[520, 660].map((x) => P('Der Toast', (g) => { rp(g, [x - 56, 400, 6, x - 50, 268, 10, x - 72, 228, 26, x - 30, 192, 30, x + 30, 192, 30, x + 72, 228, 26, x + 50, 268, 10, x + 56, 400, 6], C.woodD); rp(g, [x - 40, 390, 6, x - 36, 270, 10, x - 52, 232, 18, x - 24, 208, 22, x + 24, 208, 22, x + 52, 232, 18, x + 36, 270, 10, x + 40, 390, 6], C.yellow, 0); circle(g, x - 14, 250, 4, C.woodD, 0); circle(g, x + 18, 238, 4, C.woodD, 0); circle(g, x + 12, 272, 4, C.woodD, 0); }, { k: 'toast', mv: (t) => [0, -Math.abs(Math.sin(t * 4.2)) * (x > 600 ? 84 : 66), osc(t, 4, x > 600 ? 0.1 : -0.1)] })),
    P('Der Toaster', (g, t) => { for (const x of [430, 740]) bx(g, x, 540, 40, 22, 6, C.dark); rp(g, [380, 550, 26, 390, 300, 60, 790, 300, 60, 800, 550, 26], C.metal); rp(g, [385, 552, 24, 382, 480, 4, 798, 480, 4, 797, 552, 24], C.red); hl(g, [450, 318, 730, 318], 9); hl(g, [412, 350, 406, 450], 8); box(g, 450, 304, 140, 9, 4, C.ink, 0); box(g, 590, 304, 140, 9, 4, C.ink, 0); g.beginPath(); g.arc(560, 385, 16, 0, 7); g.arc(620, 385, 16, 0, 7); g.fillStyle = C.ink; g.fill(); g.beginPath(); g.arc(590, 400, 34, 0.4, Math.PI - 0.4); ink(g, null, 6); if (t) steam(g, 590, 290, t, 20, 130, 0.8); }),
    P('Der Hebel', (g) => { bx(g, 794, 330, 22, 160, 8, C.metalD); bx(g, 786, 352, 74, 40, 14, C.red); }, { mv: (t) => [0, sw(t, 8.4) * 40] })] },

  { name: 'das Flugzeug', sc: 'sky', go: [520, 40], mv: (t) => [osc(t, 1.4, 20), osc(t, 2.6, 18) - 10 * amp(t), osc(t, 2.6, 0.06)], snd: 'motor', parts: [
    P('Das Leitwerk', (g) => { rp(g, [300, 350, 6, 262, 215, 22, 330, 215, 20, 400, 340, 6], C.yellow); hl(g, [292, 238, 312, 310]); rp(g, [250, 352, 10, 270, 326, 10, 385, 326, 6, 385, 358, 8], C.yellowD); }),
    P('Der Rumpf', (g) => {
      line(g, [690, 440, 690, 505], C.ink, 12); wh(g, 690, 522, 32, 0, C.yellow); win(g, [545, 285, 10, 590, 225, 26, 680, 225, 30, 725, 290, 10]);
      g.beginPath(); g.moveTo(280, 325); g.lineTo(560, 278); g.lineTo(780, 278); g.quadraticCurveTo(868, 288, 868, 365); g.quadraticCurveTo(868, 440, 780, 448); g.lineTo(560, 448); g.quadraticCurveTo(380, 430, 280, 372); g.quadraticCurveTo(262, 348, 280, 325); g.closePath(); ink(g, C.red);
      hl(g, [590, 292, 780, 292]); sh(g, [440, 412, 820, 412, 780, 443, 560, 443]); line(g, [800, 284, 800, 445], C.redD, 6); circle(g, 480, 355, 30, C.cream); star(g, 480, 356, 19, C.blue, 3.5);
    }),
    P('Der Flügel', (g) => { rp(g, [560, 375, 14, 745, 375, 14, 650, 475, 26, 420, 475, 30], C.yellow); hl(g, [570, 387, 725, 387]); line(g, [488, 455, 640, 455], C.yellowD, 6); line(g, [530, 425, 668, 425], C.yellowD, 5); }),
    P('Der Propeller', (g, t) => { const k = t ? Math.cos(t * 26) : 1; if (t) el(g, 906, 363, 12, 118, 'rgba(255,255,255,.45)', 0); at(g, 906, 363, () => { for (const d of [-1, 1]) at(g, 0, 0, () => { g.beginPath(); g.moveTo(-7, 0); g.quadraticCurveTo(-24, -70, 0, -112); g.quadraticCurveTo(24, -70, 7, 0); g.closePath(); ink(g, C.wood); }, 0, 1, d * k); }); g.beginPath(); g.moveTo(872, 328); g.quadraticCurveTo(946, 338, 946, 363); g.quadraticCurveTo(946, 388, 872, 398); g.closePath(); ink(g, C.metal); hl(g, [884, 345, 920, 352]); })] },

  { name: 'den Kipplaster', sc: 'road', snd: 'motor', front: (g, t) => { if (t > 0.3) jet(g, 325, 400, -130, -20, t - 0.3, C.woodD, 13, 0.62, 12); }, parts: [
    P('Die Mulde', (g) => { g.beginPath(); g.moveTo(350, 270); g.quadraticCurveTo(400, 190, 465, 228); g.quadraticCurveTo(530, 175, 590, 262); g.closePath(); ink(g, C.wood); circle(g, 430, 248, 9, C.woodD, 0); circle(g, 505, 240, 11, C.woodD, 0); rp(g, [285, 262, 8, 655, 262, 8, 655, 215, 8, 720, 215, 10, 640, 420, 14, 345, 420, 24], C.yellow); for (const x of [375, 455, 535, 610]) line(g, [x, 278, x + (x < 400 ? 12 : 0), 405], C.yellowD, 9); hl(g, [305, 274, 640, 274]); }, { mv: (t) => [0, 0, -0.32 * to(t, 0.8)], pv: [370, 420] }),
    P('Der Laster', (g, t) => { bx(g, 330, 422, 580, 50, 10, C.dark); rp(g, [700, 470, 10, 700, 285, 26, 830, 285, 30, 880, 375, 14, 925, 390, 24, 925, 470, 10], C.red); win(g, [728, 310, 10, 815, 310, 16, 850, 380, 10, 728, 380, 8]); hl(g, [725, 297, 815, 297]); line(g, [775, 392, 775, 455], C.redD, 5); box(g, 735, 400, 26, 10, 5, C.cream, 3.5); lamp(g, 908, 418, 15, t > 0); bx(g, 895, 455, 48, 22, 6, C.metal); }),
    ...[430, 790].map((x) => P('Das Rad', (g) => wh(g, x, 496, 64, 0, C.yellow), { k: 'w' }))] },

  { name: 'den Hubschrauber', sc: 'sky', go: [60, 260], mv: (t) => [osc(t, 1.6, 30), -14 * to(t, 0.9) + osc(t, 4, 6), osc(t, 1.6, 0.06)], snd: 'motor', parts: [
    P('Die Kufen', (g) => { for (const x of [570, 710]) rod(g, [x, 455, x - 8, 530], C.metal, 9); rod(g, [488, 534, 790, 534, 822, 512], C.dark, 13); }),
    P('Der Hubschrauber', (g, t) => { rp(g, [255, 262, 18, 300, 262, 14, 330, 320, 14, 560, 335, 6, 560, 395, 6, 330, 362, 10, 285, 350, 14], C.red); bx(g, 610, 222, 60, 50, 10, C.metalD); g.beginPath(); g.moveTo(520, 340); g.quadraticCurveTo(550, 255, 660, 255); g.quadraticCurveTo(835, 262, 835, 385); g.quadraticCurveTo(835, 465, 720, 465); g.lineTo(600, 465); g.quadraticCurveTo(515, 450, 520, 340); g.closePath(); ink(g, C.red); win(g, [690, 280, 12, 765, 285, 40, 818, 340, 30, 818, 385, 10, 690, 385, 10]); wr(g, 590, 300, 70, 72, 14); sh(g, [545, 430, 810, 430, 730, 460, 600, 460]); hl(g, [560, 295, 620, 270]); circle(g, 560, 410, 16, C.yellow, 4); if (t) lamp(g, 800, 432, 11, t % 0.5 < 0.25); }),
    P('Der Rotor', (g, t) => { const k = t ? Math.cos(t * 22) : 1; rod(g, [640, 225, 640, 190], C.metal, 13); if (t) el(g, 640, 184, 300, 16, 'rgba(255,255,255,.5)', 0); at(g, 640, 184, () => { bx(g, -300, -10, 600, 20, 10, C.yellow); for (const x of [-272, 244]) box(g, x, -10, 28, 20, 4, C.red, 4); }, 0, k, 1); circle(g, 640, 184, 17, C.metalD); }),
    P('Der Heckrotor', (g) => { for (let i = 0; i < 4; i++) at(g, 278, 305, () => { rp(g, [-9, 0, 2, 9, 0, 2, 12, -62, 10, -12, -62, 10], C.yellow, 4.5); }, i * Math.PI / 2); circle(g, 278, 305, 13, C.metal); }, { mv: spin(18), pv: [278, 305] })] },

  { name: 'das Feuerwehrauto', sc: 'road', snd: 'splash', parts: [
    P('Die Leiter', (g, t) => { ladder(g, 340, 268, 800, 268, 40, C.metal, 11); if (t > 0.4) jet(g, 805, 262, 420, -90, t - 0.4, C.water, 11, 0.9, 20); bx(g, 790, 246, 34, 34, 8, C.yellow); }, { mv: (t) => [0, 0, -0.27 * to(t, 0.8)], pv: [370, 280] }),
    P('Das Feuerwehrauto', (g, t) => { bx(g, 385, 278, 46, 40, 8, C.metalD); rp(g, [285, 492, 12, 285, 308, 14, 690, 308, 6, 700, 250, 24, 850, 250, 30, 900, 370, 16, 925, 385, 16, 925, 492, 12], C.red); win(g, [728, 276, 10, 835, 276, 18, 872, 368, 8, 728, 368, 8]); poly(g, [288, 420, 922, 420, 922, 442, 288, 442], C.cream, 4); for (const x of [312, 432, 552]) { bx(g, x, 328, 104, 74, 8, C.metal); for (let i = 1; i < 4; i++) line(g, [x + 10, 334 + i * 16, x + 94, 334 + i * 16], C.metalD, 4); } hl(g, [715, 262, 830, 262]); beacon(g, 775, 252, 24, t); lamp(g, 908, 402, 13, t > 0); bx(g, 900, 468, 46, 26, 7, C.metal); arch(g, 415, 494, 74); arch(g, 795, 494, 74); }),
    ...[415, 795].map((x) => P('Das Rad', (g) => wh(g, x, 500, 60, 0, C.yellow), { k: 'w' }))] },

  { name: 'die Lokomotive', sc: 'rail', go: [330, 0], mv: (t) => [osc(t, 14, 2), -Math.abs(Math.sin(t * 12)) * 4], snd: 'motor', parts: [
    P('Der Schornstein', (g, t) => { if (t) steam(g, 800, 175, t, -190, 70, 1.2); rp(g, [778, 310, 3, 778, 235, 3, 752, 185, 8, 848, 185, 8, 822, 235, 3, 822, 310, 3], C.dark); bx(g, 744, 172, 112, 24, 10, C.red); hl(g, [790, 240, 790, 292]); }),
    P('Die Lokomotive', (g, t) => { bx(g, 312, 168, 260, 34, 15, C.redD); rp(g, [338, 470, 8, 338, 200, 6, 546, 200, 6, 546, 470, 8], C.red); wr(g, 372, 232, 138, 96, 12); bx(g, 540, 292, 330, 150, 34, C.green); for (const x of [620, 720]) { box(g, x, 290, 20, 154, 4, C.yellow, 4.5); } g.beginPath(); g.arc(675, 292, 32, Math.PI, 0); g.closePath(); ink(g, C.yellow); circle(g, 866, 365, 0, C.yellow, 0); lamp(g, 868, 328, 23, t > 0); bx(g, 310, 440, 600, 44, 8, C.dark); poly(g, [880, 484, 975, 540, 880, 540], C.red); line(g, [905, 505, 905, 535], C.redD, 6); line(g, [930, 518, 930, 535], C.redD, 6); }),
    ...[440, 720].map((x) => P('Das Rad', (g, t) => spoke(g, x, 494, 66, t * 6, 8, C.red, 14, 9), { k: 'w' }))], front: (g, t) => { const a = t * 6; rod(g, [440 + Math.cos(a) * 34, 494 + Math.sin(a) * 34, 720 + Math.cos(a) * 34, 494 + Math.sin(a) * 34], C.metal, 11); } },
];
function spark(g: G, x: number, y: number, t: number, d: number) { for (let i = 0; i < 3; i++) { const a = -0.9 + i * 0.5, r = 14 + ((t * 5 + i) % 1) * 26; line(g, [x + d * Math.cos(a) * r, y + Math.sin(a) * r, x + d * Math.cos(a) * (r + 22), y + Math.sin(a) * (r + 22)], C.orange, 8); } }
