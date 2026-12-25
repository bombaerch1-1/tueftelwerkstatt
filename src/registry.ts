import type { G, Scene, World } from './core/types';
/** Freies Bauen ohne Aufgabe. */
export interface FreeMode {
  id: string; title: string; color: string; dark: string;
  icon(g: G, x: number, y: number, s: number, t: number): void;
  open(exit: () => void): Scene;
}
// Neue Welten werden automatisch gefunden: Ordner anlegen, `export default` – fertig.
const w = import.meta.glob<{ default: World }>('./worlds/*/index.ts', { eager: true });
const f = import.meta.glob<{ default: FreeMode }>('./free/*/index.ts', { eager: true });
const ORDER = ['touch', 'build', 'machine', 'water', 'power', 'gears', 'light', 'robot'];
export const worlds: World[] = Object.values(w).map((m) => m.default).sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
export const freeModes: FreeMode[] = Object.values(f).map((m) => m.default).sort((a, b) => a.id.localeCompare(b.id));
export const worldById = (id: string) => worlds.find((x) => x.id === id);
