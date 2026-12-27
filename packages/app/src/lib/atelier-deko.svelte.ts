/**
 * Reaktiver Zustand der aktiven Raum-Umdekorationen (`Hintergrund.svelte` und `AtelierFenster.svelte`).
 *
 * Hält synchron abrufbare Object-URLs (`urlFuer(bildId)`) für alle in IndexedDB als aktiv gespeicherten
 * Raum-Dekorationen; räumt alte Object-URLs sauber frei.
 */
import {
  type BildDekoDatensatz, type MusterbuchFassung, ersetzeAlleDekos, ladeAlleDekos, loescheFassung, setzeAktiveFassung,
  speichereEntwuerfe, speichereFassung, type WartendeEntwuerfe,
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

  /** Entwürfe zur Wahl bereitlegen bzw. mit `null` verwerfen. */
  async setzeEntwuerfe(bildId: string, entwuerfe: WartendeEntwuerfe | null): Promise<void> {
    this.aktualisiere(bildId, await speichereEntwuerfe(bildId, entwuerfe));
  }

  async waehleFassung(bildId: string, fassungId: string | null): Promise<void> {
    const satz = await setzeAktiveFassung(bildId, fassungId);
    this.aktualisiere(bildId, satz);
  }

  async entferneFassung(bildId: string, fassungId: string): Promise<void> {
    const satz = await loescheFassung(bildId, fassungId);
    this.aktualisiere(bildId, satz);
  }

  /** Ersetzt alle gespeicherten Raum-Dekorationen (z. B. nach dem Import eines Vollpakets) und aktualisiert alle Object-URLs live. */
  async ersetzeAlle(saetze: readonly BildDekoDatensatz[]): Promise<boolean> {
    const ok = await ersetzeAlleDekos(saetze);
    // Passen die neuen nicht hinein, bleiben auch die alten nicht: Sie gehören zu einem anderen Gestüt
    if (!ok) await ersetzeAlleDekos([]);
    for (const url of Object.values(this.aktiveUrls)) URL.revokeObjectURL(url);
    const urls: Record<string, string> = {};
    const neuSaetze: Record<string, BildDekoDatensatz> = {};
    if (ok) {
      for (const d of saetze) {
        if (d.fassungen.length === 0) continue;
        const aktivId = d.aktivId !== null && d.fassungen.some((f) => f.id === d.aktivId) ? d.aktivId : null;
        const sauber: BildDekoDatensatz = { bildId: d.bildId, aktivId, fassungen: d.fassungen };
        neuSaetze[d.bildId] = sauber;
        const aktiv = aktivId ? sauber.fassungen.find((f) => f.id === aktivId) : null;
        if (aktiv) urls[d.bildId] = URL.createObjectURL(aktiv.blob);
      }
    }
    this.geladen = true;
    this.datensaetze = neuSaetze;
    this.aktiveUrls = urls;
    return ok;
  }
}

export const atelierDeko = new AtelierDekoZustand();
