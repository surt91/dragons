/**
 * Reaktiver Zustand der aktiven Raum-Umdekorationen (`Hintergrund.svelte` und `AtelierFenster.svelte`).
 *
 * Hält synchron abrufbare Object-URLs (`urlFuer(bildId)`) für alle in IndexedDB als aktiv gespeicherten
 * Raum-Dekorationen; räumt alte Object-URLs sauber frei.
 */
import {
  type BildDekoDatensatz, type MusterbuchFassung, ladeAlleDekos, loescheFassung, setzeAktiveFassung, speichereFassung,
} from './atelier-speicher.ts';

class AtelierDekoZustand {
  /** Aktive Object-URLs je Bild-Manifest-Schlüssel (z. B. `'kontor/kontor-2'`). */
  aktiveUrls = $state.raw<Readonly<Record<string, string>>>({});
  /** Vollständige Datensätze (inkl. Musterbuch) je BildId. */
  datensaetze = $state.raw<Readonly<Record<string, BildDekoDatensatz>>>({});
  private geladen = false;

  /** Lädt beim App-Start einmalig alle gespeicherten Dekorationen aus IndexedDB. */
  async lade(): Promise<void> {
    if (this.geladen) return;
    this.geladen = true;
    const alle = await ladeAlleDekos();
    const urls: Record<string, string> = {};
    const saetze: Record<string, BildDekoDatensatz> = {};
    for (const d of alle) {
      saetze[d.bildId] = d;
      if (d.aktivId) {
        const f = d.fassungen.find((x) => x.id === d.aktivId);
        if (f) urls[d.bildId] = URL.createObjectURL(f.blob);
      }
    }
    this.datensaetze = saetze;
    this.aktiveUrls = urls;
  }

  /** Synchroner Lookup für `Hintergrund.svelte`: liefert die dekorierte Object-URL oder `null` (= Standardbild). */
  urlFuer(bildId: string): string | null {
    return this.aktiveUrls[bildId] ?? null;
  }

  private aktualisiere(bildId: string, satz: BildDekoDatensatz | null): void {
    const altUrl = this.aktiveUrls[bildId];
    if (altUrl) URL.revokeObjectURL(altUrl);
    const urls = { ...this.aktiveUrls };
    const saetze = { ...this.datensaetze };
    if (!satz) {
      delete urls[bildId];
      delete saetze[bildId];
    } else {
      saetze[bildId] = satz;
      const aktiv = satz.aktivId ? satz.fassungen.find((f) => f.id === satz.aktivId) : null;
      if (aktiv) urls[bildId] = URL.createObjectURL(aktiv.blob);
      else delete urls[bildId];
    }
    this.datensaetze = saetze;
    this.aktiveUrls = urls;
  }

  async uebernehmeFassung(fassung: MusterbuchFassung): Promise<void> {
    const satz = await speichereFassung(fassung);
    this.aktualisiere(fassung.bildId, satz);
  }

  async waehleFassung(bildId: string, fassungId: string | null): Promise<void> {
    const satz = await setzeAktiveFassung(bildId, fassungId);
    this.aktualisiere(bildId, satz);
  }

  async entferneFassung(bildId: string, fassungId: string): Promise<void> {
    const satz = await loescheFassung(bildId, fassungId);
    this.aktualisiere(bildId, satz);
  }
}

export const atelierDeko = new AtelierDekoZustand();
