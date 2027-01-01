/** Die Soundeffekte der Minispiele und ihre Lautstärke (Katalog mit Zweck und Prompt: `werkzeuge/klaenge/klaenge.json`). */

/** Lautstärke je Klang (die Dateien sind alle gleich hoch ausgesteuert). Was oft kommt, ist leise. */
export const SPIELKLAENGE = {
  start: 0.3, jubel: 0.3,
  fluegelschlag: 0.16, fahrtwind: 0.1, sprint: 0.22, torDurch: 0.2, torVerpasst: 0.4,
  tritt: 0.16, gestreift: 0.35,
  vorstoss: 0.3, ausweichen: 0.3, abwehr: 0.4, treffer: 0.5, odem: 0.35, bandReisst: 0.3, gong: 0.3,
  schuss: 0.35, zielTreffer: 0.45, daneben: 0.35, verpufft: 0.2,
  schautritt: 0.3, glocke: 0.18, tafel: 0.25, applaus: 0.3,
  strich: 0.2, graben: 0.35,
} as const satisfies Readonly<Record<string, number>>;
export type Spielklang = keyof typeof SPIELKLAENGE;

/**
 * Zieht eine Fassung von `anzahl`, nie zweimal hintereinander dieselbe. `zufall` in [0, 1), `zuletzt` ist die vorige.
 */
export function andereFassung(anzahl: number, zuletzt: number | undefined, zufall: number): number {
  if (zuletzt === undefined || anzahl < 2) return Math.floor(zufall * anzahl);
  const i = Math.floor(zufall * (anzahl - 1));
  return i < zuletzt ? i : i + 1;
}

/** Ein Klang mit Verzögerung (s) und Anteil an seiner Lautstärke (etwa leiser für den Gegner). */
export interface Einsatz {
  readonly art: Spielklang;
  readonly nach?: number;
  readonly anteil?: number;
}
