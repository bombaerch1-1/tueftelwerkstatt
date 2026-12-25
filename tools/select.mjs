// Wählt aus Kandidaten die besten, möglichst verschiedenen Level: node tools/select.mjs ziel.json n1,n2,n3 <dateien-stufe1> <stufe2> <stufe3>  (je kommagetrennt)
import { load } from './ssr.mjs';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const [{ audit }] = await load('/src/machine/check.ts');
const [, , out, ns, ...fs] = process.argv; const res = [];
ns.split(',').forEach((n, ti) => {
  const pool = fs[ti].split(',').filter(existsSync).flatMap((f) => JSON.parse(readFileSync(f, 'utf8') || '[]')); const use = {}, pick = [];
  const ids = (l) => [...new Set([...l.f, ...l.s].map((q) => q[0].replace(/[RL]$/, '')))], sig = (l) => [...l.s.map((q) => q[0]), ...l.f.map((q) => q[0])].sort().join(); const seen = new Set();
  while (pick.length < +n && pool.length) {
    let b = 0, bs = -1e9; pool.forEach((l, i) => { const g = l.f.find((q) => ['star', 'basket', 'bell', 'cat', 'lamp', 'rocket', 'radio', 'robo', 'bucket', 'flower', 'fire'].includes(q[0]))?.[0]; const s = l.q - ids(l).reduce((a, k) => a + (use[k] ?? 0) * 0.35, 0) - (use['!' + g] ?? 0) * 1.1 - (seen.has(sig(l)) ? 50 : 0); if (s > bs) { bs = s; b = i; } });
    const l = pool.splice(b, 1)[0]; if (audit(l, 'streng', 30) || audit(l, 'test', 12)) continue; /* nur wirklich robuste */ seen.add(sig(l)); for (const k of ids(l)) use[k] = (use[k] ?? 0) + 1; for (const g of new Set(l.f.map((q) => q[0]))) use['!' + g] = (use['!' + g] ?? 0) + 1; pick.push(l);
  }
  // leichte zuerst: wenige Teile, kurze Ketten
  pick.sort((a, b) => a.s.length * 3 + a.f.length + (a.x?.length ?? 0) * 2 - (b.s.length * 3 + b.f.length + (b.x?.length ?? 0) * 2)); res.push(pick.map(({ q, ...l }) => l)); console.log(`Stufe ${ti + 1}: ${pick.length}`, Object.entries(use).filter(([k]) => k[0] !== '!').map(([k, v]) => k + v).join(' '));
});
writeFileSync(out, '[\n' + res.map((t) => '[\n' + t.map((l) => JSON.stringify(l)).join(',\n') + '\n]').join(',\n') + '\n]\n');
