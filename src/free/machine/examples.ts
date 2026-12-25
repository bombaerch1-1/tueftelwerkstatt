import type { Placed } from '../../machine/sim';
/** Fünf fertige Schaumaschinen zum Starten, Auseinandernehmen und Umbauen. */
export const EXAMPLES: Placed[][] = [
  // Wasserkraftwerk: Hahn -> Wasserrad -> Lampe, daneben Blume
  [['tap', 330, 180], ['waterwheel', 360, 400], ['lamp', 560, 600], ['tap', 760, 200], ['rampR', 780, 360], ['flower', 980, 595], ['balloon', 1100, 560], ['star', 1100, 220]],
  // Kettenreaktion: Pendel -> Domino -> Knopf -> Rakete, Ball -> Trampolin -> Glocke
  [['pendR', 190, 440], ['dominos', 340, 610], ['button', 485, 633], ['rocket', 640, 590], ['robo', 760, 595], ['rubber', 900, 160], ['trampR', 900, 625], ['bell', 1115, 420]],
  // Windpark: Ventilator -> Windräder -> Roboter und Strom-Wasserhahn -> Eimer
  [['fanR', 120, 360], ['windwheel', 300, 360], ['robo', 380, 595], ['etap', 540, 330], ['bucket', 550, 605], ['steel', 820, 170], ['cannonR', 820, 600], ['cat', 1100, 610], ['mixer', 720, 330]],
  // Kugelbahn quer durch die Werkstatt
  [['steel', 110, 160], ['rampR', 140, 230], ['beltR', 370, 310], ['rampR', 610, 400], ['beltR', 840, 480], ['basket', 1100, 610], ['wood', 300, 560], ['duck', 440, 620], ['tap', 620, 500], ['bucket', 628, 605]],
  // Schwimmbad: Wind schiebt die Badewanne mit der Stahlkugel zum Stern, Ente und Holz schwimmen, die Bowlingkugel sinkt
  [['pool', 330, 590], ['tub', 250, 510], ['steel', 250, 500], ['fanR', 60, 490], ['star', 460, 480], ['pool', 850, 590], ['duck', 740, 400], ['bowl', 850, 330], ['wood', 960, 400]],
];
