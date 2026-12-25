import type { Fx } from './fx';
import type { Sfx } from './sfx';

export type G = CanvasRenderingContext2D;
export interface Pt { x: number; y: number }
export type Tier = 1 | 2 | 3;

/** Logische Bühne: 1200 x 800. Alles wird in diesen Koordinaten gezeichnet und bedient. */
export const W = 1200;
export const H = 800;

/** Sichtbarer Bereich in logischen Koordinaten (größer/gleich der Bühne). */
export interface View { x: number; y: number; w: number; h: number }

export interface Scene {
  update(dt: number): void;
  draw(g: G, view: View): void;
  /** false zurückgeben = "nichts getroffen" -> ein weiterer Finger darf übernehmen (Handballen-Schutz). */
  down(p: Pt): boolean | void;
  move(p: Pt): void;
  up(p: Pt): void;
  enter?(): void;
  exit?(): void;
  /** Einen Schritt zurück. Der Rahmen zeichnet dafür immer denselben roten Knopf oben links; null = kein Zurück. */
  back?(): (() => void) | null;
}

/** Eine einzelne Kinder-Geste. Wird von der Geisterhand vorgemacht UND vom Test-Bot ausgeführt. */
export type Gesture =
  | { kind: 'tap'; at: Pt }
  | { kind: 'hold'; at: Pt; secs: number }
  | { kind: 'drag'; path: Pt[] };

export interface PuzzleCtx {
  /** Genau einmal aufrufen, wenn gelöst. Rahmen übernimmt Konfetti, Speichern, "Weiter"-Knopf. */
  win(): void;
  /** Kurzer gesprochener deutscher Satz. */
  say(text: string): void;
  sfx: Sfx;
  fx: Fx;
}

export interface Puzzle {
  update(dt: number): void;
  draw(g: G, view: View): void;
  down(p: Pt): boolean | void;
  move(p: Pt): void;
  up(p: Pt): void;
  /** Nächster richtiger Zug ab dem AKTUELLEN Zustand. null = gerade nur abwarten (z.B. Simulation läuft). */
  hint(): Gesture | null;
  exit?(): void;
}

export interface LevelInfo { id: string; tier: Tier; n: number }

export interface World {
  id: string;
  /** Wird vorgelesen, nie als einzige Information angezeigt. */
  title: string;
  color: string;
  dark: string;
  icon(g: G, x: number, y: number, s: number, t: number): void;
  levels: LevelInfo[];
  /** Gesprochene Aufgabe beim Start eines Levels. */
  intro(level: LevelInfo): string;
  create(level: LevelInfo, ctx: PuzzleCtx): Puzzle;
}

export function makeLevels(world: string, counts: [number, number, number]): LevelInfo[] {
  const out: LevelInfo[] = [];
  counts.forEach((c, i) => {
    for (let n = 1; n <= c; n++) out.push({ id: `${world}-${i + 1}-${n}`, tier: (i + 1) as Tier, n });
  });
  return out;
}
