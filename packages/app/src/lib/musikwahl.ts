/**
 * Welche Musik wo spielt (design/oberflaeche/klang-und-musik.md): je Raum ein Stück, im Winter draußen ein eigenes, und
 * Fenster, die den Ort wechseln (Ausflug, Festtag), haben ihre eigene Wahl. Reine Funktion; es spielt `musik.ts`.
 */
import type { Disziplin } from '@drachen/kern';
import type { FensterArt, RaumId } from './fenster.ts';

export const MUSIKSTUECKE = ['hof', 'stube', 'stadt', 'festtag', 'reise', 'winter'] as const;
export type Musikstueck = (typeof MUSIKSTUECKE)[number];

/** Musik je Raum; `winter` gilt, solange draußen Winter ist. */
const RAUM_MUSIK = {
  hof: { stueck: 'hof', winter: 'winter' },
  stall: { stueck: 'hof', winter: 'winter' },
  box: { stueck: 'hof', winter: 'winter' },
  trainingsplatz: { stueck: 'hof', winter: 'winter' },
  bruthaus: { stueck: 'stube', winter: 'stube' },
  labor: { stueck: 'stube', winter: 'stube' },
  kontor: { stueck: 'stube', winter: 'stube' },
  trophaeenzimmer: { stueck: 'stube', winter: 'stube' },
  waechterhalle: { stueck: 'reise', winter: 'reise' },
  stadt: { stueck: 'stadt', winter: 'stadt' },
  haendlerhof: { stueck: 'stadt', winter: 'stadt' },
} as const satisfies Readonly<Record<RaumId, { readonly stueck: Musikstueck; readonly winter: Musikstueck }>>;

/** In der Schau gibt der Takt den Einsatz, im Kampf kündigen Töne Angriffe an: Dort schweigt die Musik. */
const WETTBEWERB_MUSIK = { schau: null, kampf: null, rennen: 'festtag', zielschiessen: 'festtag' } as const satisfies Readonly<Record<Disziplin, Musikstueck | null>>;

/** Fenster mit eigener Musik; in allen übrigen läuft weiter, was darunter spielt. */
const FENSTER_MUSIK: Readonly<Partial<Record<FensterArt, Musikstueck | 'wettbewerb' | null>>> = {
  anschlagbrett: 'festtag', ergebnis: 'festtag', preisverleihung: 'festtag',
  minispiel: 'wettbewerb', zuschauen: 'wettbewerb', uebungslauf: 'wettbewerb',
  ausflug: 'reise', abenteuerbuch: 'reise', karte: 'reise', expedition: 'reise',
  // Proben sind kurz und können jedes Minispiel sein
  probe: null,
};

export interface Musiklage {
  readonly raum: RaumId | null;
  readonly winter: boolean;
  /** Offene Fenster, das oberste zuletzt. */
  readonly fenster: readonly FensterArt[];
  /** Disziplin des laufenden Minispiels, wenn eines offen ist. */
  readonly disziplin: Disziplin | null;
}

/** Das Stück zur Lage; `null`: Stille. */
export function musikFuer({ raum, winter, fenster, disziplin }: Musiklage): Musikstueck | null {
  if (!raum) return null;
  for (const art of fenster.toReversed()) {
    const wahl = FENSTER_MUSIK[art];
    if (wahl === undefined) continue;
    if (wahl === 'wettbewerb') return disziplin && WETTBEWERB_MUSIK[disziplin];
    return wahl;
  }
  return RAUM_MUSIK[raum][winter ? 'winter' : 'stueck'];
}

/** Lautstärke des Reglers (0 … 1) als Pegel: quadratisch, weil das Ohr so gleichmäßige Schritte hört. */
export const musikPegel = (regler: number): number => 0.7 * regler ** 2;
