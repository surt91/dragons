/**
 * Wachssiegel der Briefe und Urkunden (`Siegel.svelte`): rot für Verband und Festkomitee, gold für Ehrungen des
 * Verbands, das Königshaus mit der Krone (`HOF_SIEGEL`) und je
 * Rivale mit Züchter ein eigenes, das seine Briefe siegelt (ADR 0027, Nachtrag 2026-11-17). Alle liegen als gemalte
 * Bilder in `stil/papier/siegel-*.webp` mit Herkunft daneben (Siegel der Rivalen: `werkzeuge/siegel/`).
 */
import type { RivaleId, Wappen, WappenSymbol, ZUECHTER } from '@drachen/kern';

/** Rivalen-Gestüt mit Züchter (die Feldfüller haben `null` in `ZUECHTER`). */
type RivaleMitZuechter = { [K in RivaleId]: (typeof ZUECHTER)[K] extends null ? never : K }[RivaleId];

/** Name eines Siegels: Datei in `stil/papier/` ohne Endung. */
export type SiegelName = 'siegel-rot' | 'siegel-gold' | `siegel-${RivaleMitZuechter}`;

/**
 * Siegel je Rivalen-Gestüt, vollständig: Ein Gestüt mit Züchter braucht ein Siegel, ein Feldfüller hat keines (er
 * schreibt keine Briefe). Bekommt ein Gestüt einen Züchter, ist das ein Typfehler, bis sein Siegel hier steht.
 */
const RIVALEN_SIEGEL = {
  ammerland: 'siegel-ammerland',
  nebelmoor: null,
  kaltfurt: 'siegel-kaltfurt',
  rabenstein: null,
  silberquell: 'siegel-silberquell',
  dornenhag: null,
  wolkenweid: 'siegel-wolkenweid',
  glutgrund: 'siegel-glutgrund',
} as const satisfies { readonly [K in RivaleId]: (typeof ZUECHTER)[K] extends null ? null : `siegel-${K}` };

/** Siegel eines Rivalen-Gestüts; `null` für die Feldfüller ohne Züchter. */
export function rivalenSiegel(id: RivaleId): SiegelName | null {
  return RIVALEN_SIEGEL[id];
}

/** Namen aller Siegel der Rivalen (für das Vorladen in Stufe 2). */
export const RIVALEN_SIEGEL_NAMEN: readonly SiegelName[] = Object.values(RIVALEN_SIEGEL).filter((n): n is NonNullable<typeof n> => n !== null);

const DATEIEN = import.meta.glob<string>('../../stil/papier/siegel-*.webp', { eager: true, query: '?url', import: 'default' });

/** Adresse der Bilddatei eines Siegels. Fehlt sie, ist das ein Fehler (ein Test prüft jedes Siegel). */
export function siegelUrl(name: SiegelName): string {
  const url = DATEIEN[`../../stil/papier/${name}.webp`];
  if (!url) throw new Error(`Siegel ohne Bild: ${name}`);
  return url;
}

// ---------------------------------------------------------------- Siegel des eigenen Gestüts

/**
 * Siegel des eigenen Gestüts (ADR 0031, Nachtrag 2026-11-17): je Figur des Wappens ein gemaltes Wachs in neutralem
 * Silbergrau und ein gemeinsames Paar Bänder, beide grau; `GestuetSiegel.svelte` tönt sie in den Wappenfarben.
 * Sie liegen in `stil/siegel/` (nicht bei den Papiertexturen), damit nur das gewählte geladen wird.
 */
const EIGENE = import.meta.glob<string>('../../stil/siegel/*.webp', { eager: true, query: '?url', import: 'default' });

/** Adresse einer Datei der eigenen Siegel (`<symbol>` oder `baender`). Fehlt sie, ist das ein Fehler. */
function eigeneDatei(name: WappenSymbol | 'baender'): string {
  const url = EIGENE[`../../stil/siegel/${name}.webp`];
  if (!url) throw new Error(`Eigenes Siegel ohne Bild: ${name}`);
  return url;
}

/** Wachs des eigenen Siegels mit der Figur des Wappens. */
export function eigenesWachsUrl(symbol: WappenSymbol): string {
  return eigeneDatei(symbol);
}

/** Die beiden Bänder unter dem eigenen Siegel; Leinwand `EIGENE_BREITE` × `EIGENE_BAENDER_HOEHE`, das Wachs liegt oben im Quadrat. */
export function eigeneBaenderUrl(): string {
  return eigeneDatei('baender');
}
/** Breite aller Bilder der eigenen Siegel; das Wachs ist ein Quadrat dieser Seite (ein Test gleicht es ab). */
export const EIGENE_BREITE = 320;
/** Höhe der Bänder-Leinwand bei `EIGENE_BREITE` (ein Test gleicht sie mit der Herkunft der Datei ab). */
export const EIGENE_BAENDER_HOEHE = 416;

/**
 * Siegel des Königshauses (Einladung an den Hof): Krone in blauem Wachs mit goldenem Band, gezeichnet wie die Siegel
 * der Gestüte. Das goldene Siegel mit dem Drachenkopf gehört dem Verband.
 */
export const HOF_SIEGEL: Wappen = { feld: 'blau', figur: 'gold', symbol: 'krone' };

/** Dateien des Siegels zu einem Wappen (für das Vorladen in Stufe 2: nur das gewählte, nicht alle). */
export function eigenesSiegelUrls(wappen: Wappen): string[] {
  return [eigenesWachsUrl(wappen.symbol), eigeneBaenderUrl()];
}
