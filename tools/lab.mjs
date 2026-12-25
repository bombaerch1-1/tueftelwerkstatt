// Verlauf eines Aufbaus ansehen: node tools/lab.mjs '[["steel",200,150],["rampR",220,300],["basket",600,610]]'
import { load } from './ssr.mjs';
const [{ Sim, inst }] = await load('/src/machine/sim.ts'); const p = JSON.parse(process.argv[2]); const s = new Sim(p.map(inst)); let i = 0;
while (!s.over) { s.step(); if (i++ % 12 === 0) console.log(s.t.toFixed(1), s.dyn.filter((d) => d.u.kind !== 'drop').slice(0, 5).map((d) => `${d.u.it.def.id}(${(d.b.getPosition().x * 40) | 0},${(d.b.getPosition().y * 40) | 0})`).join(' '), 'drops', s.dyn.filter((d) => d.u.kind === 'drop').length, s.parts.filter((q) => q.on || q.done || q.n).map((q) => q.def.id + (q.on ? '+' : '') + (q.done ? '*' : '') + q.n.toFixed(1)).join(' ')); if (s.won) { console.log('GELÖST', s.t.toFixed(2)); break; } }
