import type { App } from '../core/app';
import { freeModes, worldById } from '../registry';
import { HomeScene } from './home';
import { LevelsScene } from './levels';
import { PlayScene } from './play';
import { ProfileScene } from './profile';

let app: App;
const hash = (h: string) => { try { history.replaceState(null, '', '#' + h); } catch { /* eingebettet */ } };
export const nav = {
  init(a: App) { app = a; },
  home() { hash('/'); app.go(() => new HomeScene()); },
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
