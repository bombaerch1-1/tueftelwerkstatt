import type { MachineLevel } from '../../machine/puzzle';
/** Handgebaute Einführungen: jedes neue Bauteil bekommt einen eigenen, klaren Auftritt. Geprüft in tests/machine.test.ts. */
const t1: MachineLevel[] = [
  { f: [['steel', 880, 160], ['basket', 600, 610]], s: [['rampL', 850, 330]], say: 'Zieh die Rampe an ihren Platz. Dann drück auf den grünen Knopf!' },
  { f: [['wood', 300, 160], ['rampR', 520, 420], ['basket', 780, 610]], s: [['rampR', 340, 300]] },
  { f: [['wood', 200, 260], ['long', 260, 294], ['basket', 640, 610]], s: [['fanR', 90, 255]], say: 'Puste den Ball in den Korb!' },
  { f: [['balloon', 300, 560], ['star', 560, 290]], s: [['fanR', 170, 340]], say: 'Puste den Ballon zum Stern!' },
  { f: [['tap', 480, 200], ['flower', 700, 595]], s: [['rampR', 500, 380]] },
  { f: [['rubber', 420, 160], ['bell', 640, 420]], s: [['trampR', 420, 625]] },
  { f: [['steel', 500, 180], ['lamp', 700, 600]], s: [['button', 500, 633]], say: 'Die Kugel drückt den Knopf. Dann geht das Licht an!' },
  { f: [['rocket', 780, 590], ['button', 610, 633], ['rampR', 340, 330]], s: [['steel', 320, 200]] },
  { f: [['pendR', 470, 440], ['button', 765, 633], ['rocket', 940, 590]], s: [['dominos', 620, 610]], say: 'Die Dominosteine fallen um. Der letzte drückt den Knopf!' },
];
const t2: MachineLevel[] = [
  { f: [['tap', 330, 180], ['lamp', 560, 600]], s: [['waterwheel', 360, 420]], say: 'Das Wasser dreht das Rad. Dann leuchtet die Lampe!' },
  { f: [['fanR', 180, 420], ['robo', 620, 595]], s: [['windwheel', 400, 420]], say: 'Der Wind macht Strom. Dann tanzt der Roboter!' },
  { f: [['lamp', 440, 420], ['radio', 860, 610], ['battery', 260, 610]], s: [['solar', 690, 440]], say: 'Licht macht Strom! Stell die Solarzelle auf.' },
  { f: [['steel', 420, 170], ['radio', 860, 610]], s: [['cannonR', 420, 600], ['button', 1080, 633]] },
  { f: [['steel', 300, 200], ['etap', 460, 420], ['flower', 470, 595]], s: [['button', 300, 633]], say: 'Der Knopf öffnet den Wasserhahn!' },
  { f: [['wood', 460, 580], ['lift', 470, 625], ['rampR', 638, 500], ['basket', 830, 610]], s: [['battery', 260, 610]], say: 'Der Aufzug braucht Strom!' },
  { f: [['steel', 200, 240], ['beltR', 220, 290], ['long', 480, 330], ['gate', 560, 240], ['basket', 700, 610]], s: [['battery', 440, 480]], say: 'Die Schranke braucht Strom. Dann ist der Weg frei!' },
  { f: [['balloon', 500, 560], ['needle', 500, 420], ['star', 880, 280]], s: [['fanR', 260, 540]], say: 'Vorsicht, Nadel! Puste den Ballon vorbei.' },
];
const t3: MachineLevel[] = [];
export const hand: MachineLevel[][] = [t1, t2, t3];
