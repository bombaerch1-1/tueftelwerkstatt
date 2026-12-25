import type { App } from '../core/app';
import { freeModes, worldById } from '../registry';
import { HomeScene } from './home';
import { LevelsScene } from './levels';
import { PlayScene } from './play';
import { closeParents } from './parents';
import { ProfileScene } from './profile';

let app: App;
/** Ein Zusatzeintrag im Verlauf fängt Zurück-Taste und Zurück-Wischen des Browsers ab. Von der Startseite aus verlässt man die App. */
let armed = false, cur = '/';
const hash = (h: string, deep = true) => { cur = h; try { if (deep && !armed) { history.replaceState({ base: 1 }, ''); history.pushState({ in: 1 }, '', '#' + h); armed = true; } else history.replaceState(armed ? { in: 1 } : { base: 1 }, '', '#' + h); } catch { /* eingebettet */ } };
export const nav = {
  init(a: App) { app = a; addEventListener('keydown', (e) => { if (e.key === 'Escape' && !closeParents()) app.back(); }); },
  /** Zurück aus dem Browser: true = im Spiel verarbeitet. */
  popped(state: unknown) {
    if (!(state as { base?: number } | null)?.base) return false; armed = false; if (closeParents()) return true;
    const was = cur; if (app.back() && !armed && cur === was) hash(was); return true;
  },
  home() { hash('/', false); app.go(() => new HomeScene()); },
  profile() { hash('/wer'); app.go(() => new ProfileScene()); },
  levels(w: string) { const x = worldById(w); if (!x) return this.home(); hash('/w/' + w); app.go(() => new LevelsScene(x)); },
  play(w: string, l: string) { const x = worldById(w), i = x?.levels.find((q) => q.id === l); if (!x || !i) return this.home(); hash('/l/' + l); app.go(() => new PlayScene(x, i)); },
  free(id: string) { const f = freeModes.find((x) => x.id === id); if (!f) return this.home(); hash('/f/' + id); app.go(() => f.open(() => nav.home())); },
  /** #/l/<level-id>, #/w/<welt>, #/f/<modus> – praktisch für Tests und Eltern. */
  route(h: string) {
    const [, k, id] = h.replace('#', '').split('/');
    if (k === 'l' && id) this.play(id.split('-')[0], id); else if (k === 'w') this.levels(id); else if (k === 'f') this.free(id); else if (k === 'wer') this.profile(); else this.home();
  },
};
