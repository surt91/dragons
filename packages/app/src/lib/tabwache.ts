/**
 * Nur ein Tab schreibt den Spielstand: Der zuletzt geöffnete übernimmt, ein älterer speichert nicht mehr und zeigt das an
 * (`TabHinweis.svelte`). Sonst überschriebe ein liegen gebliebener Tab den neueren Stand mit seinem alten.
 *
 * Die Marke liegt neben dem Spielstand im selben Speicher. Vor jedem Schreiben fragt der Store `gehoertUns`; so hängt der
 * Schutz nicht daran, dass der Browser einem ruhenden Tab das `storage`-Ereignis zustellt.
 */
import type { Speicher } from './speicher.ts';

export const TAB_SCHLUESSEL = 'drachengestuet.tab';

export class Tabwache {
  private readonly speicher: Speicher;
  private readonly marke: string;

  constructor(speicher: Speicher, marke: string) {
    this.speicher = speicher;
    this.marke = marke;
  }

  /** Dieser Tab übernimmt das Speichern. */
  uebernimm(): void {
    try {
      this.speicher.setItem(TAB_SCHLUESSEL, this.marke);
    } catch {
      // Voller Speicher: `gehoertUns` lässt weiter schreiben, solange niemand anderes übernommen hat
    }
  }

  /** Hat seit `uebernimm` kein anderer Tab übernommen? */
  gehoertUns(): boolean {
    try {
      const m = this.speicher.getItem(TAB_SCHLUESSEL);
      return m === null || m === this.marke;
    } catch {
      return true;
    }
  }
}
