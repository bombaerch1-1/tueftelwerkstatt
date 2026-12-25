import type { Placed } from '../../machine/sim';
/** Fünf fertige Schaumaschinen zum Starten, Auseinandernehmen und Umbauen. */
export const EXAMPLES: Placed[][] = [
  // Wasserkraftwerk: Hahn -> Wasserrad -> Lampe, daneben Blume
  [['tap', 330, 180], ['waterwheel', 360, 400], ['lamp', 560, 600], ['tap', 760, 200], ['rampR', 780, 360], ['flower', 1050, 595], ['balloon', 1200, 560], ['star', 1200, 220]],
  // Kettenreaktion: Pendel -> Domino -> Knopf -> Rakete, Ball -> Trampolin -> Glocke
  [['pendR', 190, 440], ['dominos', 340, 610], ['button', 485, 633], ['rocket', 640, 590], ['robo', 760, 595], ['rubber', 900, 160], ['trampR', 900, 625], ['bell', 1115, 420]],
  // Windpark: Ventilator -> Windräder -> Roboter und Strom-Wasserhahn -> Eimer
  [['fanR', 120, 360], ['windwheel', 300, 360], ['robo', 380, 595], ['etap', 540, 330], ['bucket', 550, 605], ['steel', 820, 170], ['cannonR', 820, 600], ['cat', 1100, 610], ['mixer', 720, 330]],
  // Kugelbahn quer durch die Werkstatt
  [['steel', 110, 160], ['rampR', 140, 230], ['beltR', 370, 310], ['rampR', 610, 400], ['beltR', 840, 480], ['basket', 1100, 610], ['wood', 300, 560], ['duck', 440, 620], ['tap', 620, 500], ['bucket', 628, 605]],
  // Schwimmbad: Wind schiebt die Badewanne mit der Stahlkugel zum Stern, Ente und Holz schwimmen, die Bowlingkugel sinkt
  [['pool', 330, 590], ['tub', 250, 510], ['steel', 250, 500], ['fanR', 60, 490], ['star', 460, 480], ['pool', 850, 590], ['duck', 740, 400], ['bowl', 850, 330], ['wood', 960, 400]],
];
/** Kabel: von Teil, zu Teil, Anschluss. i = Strom, c = Steuerstrom; x/y = automatisches Kabel abgezogen. */
export type Cable = [number, number, 'i' | 'c' | 'x' | 'y'];
export const MORE: { b: Placed[]; w: Cable[] }[] = [
  // Schaltkasten: Batterie -> Schalter -> Lampe; Kugel löst die Lichtschranke (Hupe) und den Knopf aus, der über ein Relais den Roboter schaltet
  { b: [['battery', 110, 600], ['switch1', 270, 560], ['lamp', 430, 590], ['steel', 640, 170], ['rampR', 680, 240], ['barrier', 890, 380], ['relay', 660, 470], ['battery', 570, 610], ['robo', 800, 595], ['button', 985, 633], ['horn', 1150, 600], ['blinker', 1130, 420], ['lamp', 1300, 330]],
    w: [[0, 1, 'i'], [1, 2, 'i'], [9, 6, 'c'], [7, 6, 'i'], [6, 8, 'i'], [5, 10, 'i'], [7, 11, 'i'], [11, 12, 'i']] },
  // Wasserpark: Pumpe holt Wasser aus dem Becken in die Wanne, Boot segelt im Wind, Regen auf die Blume
  { b: [['pool', 380, 590], ['pump', 300, 500], ['battery', 110, 600], ['switch1', 110, 480], ['waterwheel', 420, 330], ['lamp', 640, 590], ['pool', 930, 590], ['boat', 830, 500], ['fanR', 640, 470], ['star', 1040, 470], ['cloud', 1230, 200], ['flower', 1230, 595]],
    w: [[2, 3, 'i'], [3, 1, 'i'], [4, 5, 'i']] },
];
