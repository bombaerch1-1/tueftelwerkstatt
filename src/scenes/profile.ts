import type { G, Pt, Scene, Tier, View } from '../core/types';
import { C, bench, box, circle, robot } from '../core/art';
import { Btn } from '../core/ui';
import { sfx } from '../core/sfx';
import { say } from '../core/speech';
import { store } from '../core/store';
import { AVATAR_NAMES, avatar } from './avatars';
import { nav } from './nav';

/** Wer spielt? Tier antippen, danach kleine/mittlere/große Roboter = Altersstufe. */
export class ProfileScene implements Scene {
  private t = 0; private pick = -1; private back = new Btn(60, 60, 44, 'back', C.red, () => { this.pick = -1; });
  private cards = [0, 1, 2, 3].map((i) => ({ x: 180 + i * 280, y: 480 }));
  private tiers = [1, 2, 3].map((k) => ({ x: 230 + (k - 1) * 370, y: 480 }));
  enter() { say('Hallo! Welches Tier bist du?'); }
  update(dt: number) { this.t += dt; this.back.update(dt); }
  draw(g: G, v: View) {
    bench(g, v, '#cfe8e2'); this.back.visible = this.pick >= 0; this.back.draw(g);
    if (this.pick < 0) {
      robot(g, 600, 262, 210, this.t, 0);
      this.cards.forEach((c, i) => { const p = store.data.profiles[i]; box(g, c.x - 122, c.y - 140, 244, 290, 34, p ? C.cream : '#e4f1ec'); avatar(g, i, c.x, c.y + Math.sin(this.t * 2 + i) * 6, 84); if (p) this.stars(g, c.x, c.y + 122, p.tier); });
    } else {
      avatar(g, this.pick, 600, 160, 74);
      this.tiers.forEach((c, i) => { box(g, c.x - 160, c.y - 200, 320, 420, 40, [C.mint, C.yellow, C.pink][i]); robot(g, c.x, c.y + 130, 150 + i * 75, this.t + i, 0, [C.green, C.orange, C.red][i]); this.stars(g, c.x, c.y + 185, i + 1); });
    }
  }
  private stars(g: G, x: number, y: number, n: number) { for (let i = 0; i < n; i++) circle(g, x + (i - (n - 1) / 2) * 34, y, 11, C.red, 4); }
  down(p: Pt) {
    if (this.back.down(p)) return true;
    if (this.pick < 0) {
      const i = this.cards.findIndex((c) => Math.abs(p.x - c.x) < 135 && Math.abs(p.y - c.y) < 160); if (i < 0) return false; sfx.good(); say(AVATAR_NAMES[i] + '!');
      if (store.data.profiles[i]) { store.select(i); nav.home(); } else { this.pick = i; say(AVATAR_NAMES[i] + '! Und wie groß bist du?'); } return true;
    }
    const i = this.tiers.findIndex((c) => Math.abs(p.x - c.x) < 175 && Math.abs(p.y - c.y) < 220); if (i < 0) return false;
    sfx.good(); store.create(this.pick, (i + 1) as Tier); nav.home(); return true;
  }
  move() { /* nichts */ }
  up(p: Pt) { this.back.up(p); }
}
