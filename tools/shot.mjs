// Bildschirmfotos: node tools/shot.mjs <port> <name>=<route>[@x,y;x,y;x1,y1>x2,y2;w500] ...   (Koordinaten in 1200x800-Bühne)
// Beispiel: node tools/shot.mjs 5173 wasser=/l/water-1-1@600,400;w300
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
let chromium; try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { ({ chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')); }
const [port, ...jobs] = process.argv.slice(2); mkdirSync('shots', { recursive: true });
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1 });
pg.on('pageerror', (e) => console.log('FEHLER', e.message)); pg.on('console', (m) => m.type() === 'error' && !/40[34]/.test(m.text()) && console.log('KONSOLE', m.text()));
const s = Math.min(1180 / 1200, 820 / 800), ox = (1180 - 1200 * s) / 2, oy = (820 - 800 * s) / 2, P = (q) => { const [x, y] = q.split(',').map(Number); return [x * s + ox, y * s + oy]; };
for (const j of jobs) {
  const i = j.indexOf('='), name = j.slice(0, i), [route, acts = ''] = j.slice(i + 1).split('@');
  await pg.goto('about:blank'); await pg.goto(`http://localhost:${port}/#${route}`); await pg.waitForTimeout(900);
  for (const a of acts.split(';').filter(Boolean)) {
    if (a[0] === 'w') await pg.waitForTimeout(+a.slice(1));
    else if (a.includes('>')) { const q = a.split('>').map(P); await pg.mouse.move(...q[0]); await pg.mouse.down(); for (const r of q.slice(1)) await pg.mouse.move(...r, { steps: 10 }); await pg.mouse.up(); await pg.waitForTimeout(120); }
    else { await pg.mouse.move(...P(a)); await pg.mouse.down(); await pg.waitForTimeout(60); await pg.mouse.up(); await pg.waitForTimeout(120); }
  }
  await pg.screenshot({ path: `shots/${name}.png` }); console.log(`shots/${name}.png`);
}
await b.close();
