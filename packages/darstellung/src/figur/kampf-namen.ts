/**
 * Namen des Bänderkampfs (ADR 0028), wie sie die Darstellung braucht: Ansagen (grobe Zeichen), feine Zeichen,
 * Kommandos, die Bewegungen der Ausführung und die drei Bänder.
 *
 * Die Kennungen sind genau die des Kerns (`Zeichen`, `FeinesZeichen`, `Kommando` in
 * `kern/src/spiel/daten/minispiele.ts`, Zweig `kampf-kern`), damit die App sie ohne Übersetzung durchreicht. Solange der
 * Kampf nicht im Kern auf `main` steht, stehen sie hier noch einmal; danach werden die drei Typen aus `@drachen/kern`
 * übernommen (Vermerk in design/beobachtungen/drachen-darstellung.md).
 */

/** Ansage mit dem ganzen Körper (Kern: `Zeichen`). */
export const KAMPF_ZEICHEN = ['ducken', 'zurueckweichen', 'schweifHeben', 'luftholen'] as const;
export type KampfZeichen = (typeof KAMPF_ZEICHEN)[number];

/** Kleines Verraten (Kern: `FeinesZeichen`). */
export const KAMPF_FEINE_ZEICHEN = ['krallen', 'schuppen', 'schweifspitze', 'nuestern'] as const;
export type KampfFeinZeichen = (typeof KAMPF_FEINE_ZEICHEN)[number];

/** Kommandos (Kern: `Kommando`); jedes hat eine Ausführung gleichen Namens. */
export const KAMPF_KOMMANDOS = ['vorstoss', 'abwehr', 'ausweichen', 'odem'] as const;
export type KampfKommando = (typeof KAMPF_KOMMANDOS)[number];

/**
 * Ausführungen: die vier Kommandos, der Schweifhieb (Konter nach gelungenem Ausweichen), Getroffen (ein Band reißt ab),
 * Aufgeben (Verbeugen am Ende) und Jubel des Siegers.
 */
export const KAMPF_AUSFUEHRUNGEN = [...KAMPF_KOMMANDOS, 'schweifhieb', 'getroffen', 'aufgeben', 'jubel'] as const;
export type KampfAusfuehrung = (typeof KAMPF_AUSFUEHRUNGEN)[number];

/** Alle Bewegungen des Kampfs: die Grundstellung im Ring, die vier Ansagen und die Ausführungen. */
export const KAMPF_BEWEGUNGEN = ['kampfstand', ...KAMPF_ZEICHEN, ...KAMPF_AUSFUEHRUNGEN] as const;
export type KampfBewegung = (typeof KAMPF_BEWEGUNGEN)[number];

/** Die drei Bänder, die jeder Kämpfer trägt. */
export const BAND_ORTE = ['hals', 'flanke', 'schweif'] as const;
export type BandOrt = (typeof BAND_ORTE)[number];

/** Farbe der Bänder: die eigene Seite (links) und die gegnerische (rechts). */
export const BAND_SEITEN = ['eigen', 'gegner'] as const;
export type BandSeite = (typeof BAND_SEITEN)[number];
