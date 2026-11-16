/**
 * Wachssiegel der Briefe und Urkunden (`Siegel.svelte`): rot für Verband und Festkomitee, gold für Ehrungen und je
 * Rivale mit Züchter ein eigenes, das seine Briefe siegelt (ADR 0027, Nachtrag 2026-11-17). Alle liegen als gemalte
 * Bilder in `stil/papier/siegel-*.webp` mit Herkunft daneben (Siegel der Rivalen: `werkzeuge/siegel/`).
 */
import type { RivaleId, ZUECHTER } from '@drachen/kern';

/** Rivalen-Gestüt mit Züchter (die Feldfüller haben `null` in `ZUECHTER`). */
export type RivaleMitZuechter = { [K in RivaleId]: (typeof ZUECHTER)[K] extends null ? never : K }[RivaleId];

/** Name eines Siegels: Datei in `stil/papier/` ohne Endung. */
export type SiegelName = 'siegel-rot' | 'siegel-gold' | `siegel-${RivaleMitZuechter}`;

/**
 * Siegel je Rivalen-Gestüt, vollständig: Ein Gestüt mit Züchter braucht ein Siegel, ein Feldfüller hat keines (er
 * schreibt keine Briefe). Bekommt ein Gestüt einen Züchter, ist das ein Typfehler, bis sein Siegel hier steht.
 */
export const RIVALEN_SIEGEL = {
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
