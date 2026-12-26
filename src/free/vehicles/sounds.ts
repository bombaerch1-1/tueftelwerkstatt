import { sfx } from '../../core/sfx';
import { part } from './parts';
/** Klang eines Teils, wenn es angetippt oder ausgelöst wird. */
export function partSound(id: string) {
  switch (id) {
    case 'horn': sfx.horn(); break; case 'siren': sfx.siren(); break;
    case 'rocket': sfx.rocket(); break; case 'water': sfx.splash(0.5); break; case 'bubbles': sfx.glug(); break;
    case 'balloon': case 'sail': case 'wings': case 'chute': case 'umbrella': sfx.whoosh(); break;
    case 'disco': case 'music': sfx.tune(); break;
    case 'light': case 'lamp': sfx.power(); break; case 'antenna': sfx.beeps(); break; case 'jack': case 'cushion': case 'spring': sfx.boing(); break;
    case 'confetti': sfx.popS(); break; case 'drill': sfx.drill(); break; case 'crane': case 'shovel': case 'magnet': sfx.motor(0.8, 1, 0.8); break; case 'chimney': sfx.whistle(); break; case 'flower': sfx.bell(); break;
    default: { const p = part(id); if (p.kind === 'engine') drone(id, 1, 0.9); else if (p.kind === 'driver') sfx.popS(); else sfx.click(); }
  }
}
/** Antriebsgeräusch passend zum Motor; v = Tempo 0..1 */
export function drone(id: string | undefined, v: number, hold = 0.3) {
  if (id === 'gas') sfx.engine(0.9, 0.75 + v * 0.6, hold); else if (id === 'steam') sfx.steam(0.8, 0.7 + v * 0.7, hold); else if (id === 'prop') sfx.wind(1, 0.9 + v * 0.5, hold); else sfx.motor(id === 'emotor' ? 0.7 : 0.4, 0.7 + v * 0.6, hold);
}
