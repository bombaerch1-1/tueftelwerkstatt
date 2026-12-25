// Erzeugt die App-Icons aus der Maskottchen-Zeichnung: node tools/icons.mjs
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { transformWithOxc } from 'vite';
let chromium; try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { ({ chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')); }
const js = (await transformWithOxc(readFileSync('src/core/art.ts', 'utf8'), 'art.ts')).code.replace(/^export /gm, '').replace(/^import .*$/gm, '');
const b = await chromium.launch(), p = await b.newPage();
for (const s of [180, 192, 512]) {
  const d = await p.evaluate(`(() => { ${js}; const c = document.createElement('canvas'); c.width = c.height = ${s}; const g = c.getContext('2d'); g.scale(${s}/512, ${s}/512); g.fillStyle = '#f5b82e'; g.fillRect(0,0,512,512); gear(g, 256, 262, 236, 12, 0.13, '#fff4dc', 12, 36); circle(g, 256, 262, 160, '#8fd6bf', 10); robot(g, 256, 408, 290, 0.6, 0); return c.toDataURL('image/png'); })()`);
  writeFileSync(`public/icon-${s}.png`, Buffer.from(d.split(',')[1], 'base64'));
}
await b.close();
