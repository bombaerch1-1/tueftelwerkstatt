import { sfx } from '../../core/sfx';
import { part } from './parts';
/** Klang eines Teils, wenn es angetippt oder ausgelöst wird. */
export function partSound(id: string) {
  switch (id) {
    case 'horn': sfx.note(1); setTimeout(() => sfx.note(3), 120); break;
    case 'siren': [2, 0, 2, 0].forEach((n, i) => setTimeout(() => sfx.note(n), i * 210)); break;
    case 'rocket': sfx.rocket(); break; case 'water': case 'bubbles': sfx.splash(); break;
    case 'balloon': case 'sail': case 'wings': case 'chute': case 'umbrella': sfx.whoosh(); break;
    case 'disco': case 'music': [0, 2, 4, 5, 4].forEach((n, i) => setTimeout(() => sfx.note(n), i * 140)); break;
    case 'light': case 'lamp': case 'antenna': sfx.power(); break; case 'jack': case 'cushion': case 'spring': sfx.boing(); break;
    case 'confetti': sfx.popS(); break; case 'drill': case 'crane': case 'shovel': case 'magnet': sfx.motor(); break; case 'chimney': sfx.whoosh(); sfx.bell(); break; case 'flower': sfx.bell(); break;
    default: { const p = part(id); if (p.kind === 'engine') { sfx.motor(); sfx.power(); } else if (p.kind === 'driver') sfx.popS(); else sfx.click(); }
  }
}
