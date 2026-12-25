// node tools/mine.mjs <stufe> <sekunden> <salz> > datei.json
import { load } from './ssr.mjs';
const [{ attempt, score }] = await load('/src/machine/miner.ts'); const [, , tier, secs, salt] = process.argv; const use = {}, out = []; const end = Date.now() + secs * 1000; let i = 0;
while (Date.now() < end) { const l = attempt(`${salt}-${tier}-${i++}`, +tier, use); if (!l) continue; for (const id of new Set([...l.f, ...l.s].map((q) => q[0]))) use[id] = (use[id] ?? 0) + 1; out.push({ ...l, q: +score(l).toFixed(2) }); }
console.error(`Stufe ${tier}: ${out.length} aus ${i}`, JSON.stringify(use)); console.log(JSON.stringify(out));
