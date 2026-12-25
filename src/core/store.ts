import type { Tier } from './types';
export interface Profile { avatar: number; tier: Tier; done: Record<string, 1>; last: Record<string, string>; saves: Record<string, unknown> }
interface Data { v: 1; active: number; profiles: (Profile | null)[]; sound: boolean; voice: boolean }
const KEY = 'tueftelwerkstatt';
const fresh = (): Data => ({ v: 1, active: -1, profiles: [null, null, null, null], sound: true, voice: true });
let data = fresh();
try {
  const d = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (d && d.v === 1 && Array.isArray(d.profiles)) data = { ...fresh(), ...d };
} catch { /* privater Modus: Fortschritt nur für diese Sitzung */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* s.o. */ } };
export const store = {
  get data() { return data; },
  get profile(): Profile | null { return data.profiles[data.active] ?? null; },
  select(i: number) { data.active = i; save(); },
  create(i: number, tier: Tier) { data.profiles[i] = { avatar: i, tier, done: {}, last: {}, saves: {} }; data.active = i; save(); },
  remove(i: number) { data.profiles[i] = null; if (data.active === i) data.active = -1; save(); },
  setTier(t: Tier) { const p = this.profile; if (p) { p.tier = t; save(); } },
  isDone(id: string) { return !!this.profile?.done[id]; },
  markDone(id: string) { const p = this.profile; if (p) { p.done[id] = 1; save(); } },
  /** Beliebige JSON-Daten des aktiven Kindes (z.B. eigene Bauwerke). */
  getSave<T>(key: string): T | null { return (this.profile?.saves[key] as T) ?? null; },
  setSave(key: string, v: unknown) { const p = this.profile; if (p) { p.saves[key] = v; save(); } },
  set(k: 'sound' | 'voice', v: boolean) { data[k] = v; save(); },
};
