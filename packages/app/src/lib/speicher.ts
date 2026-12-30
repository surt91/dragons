/**
 * Speichern und Laden im Browser – reine Hilfen ohne Svelte, damit sie testbar sind.
 * Das Format selbst (Version, Migrationen, Prüfung) liefert der Kern: `serialisiere`/`deserialisiere`.
 */
import { SPIELSTAND_VERSION, type Spielstand, Spielfehler, kalender, leseSpielstand } from '@drachen/kern';
import { leseSpielstandPaket } from './spielstand-paket.ts';

/** Hier lag vor ADR 0050 der Rohtext eines Stands, der sich nicht laden ließ; das Menü bietet ihn weiter als Datei an. */
export const BESCHAEDIGT_SCHLUESSEL = 'drachengestuet.spielstand.beschaedigt';

/** Teil der Web-Storage-Schnittstelle, den wir brauchen (in Tests ersetzbar). */
export interface Speicher {
  getItem(schluessel: string): string | null;
  setItem(schluessel: string, wert: string): void;
  removeItem(schluessel: string): void;
  readonly length?: number;
  key?(index: number): string | null;
}

export type Ladeergebnis =
  | { art: 'leer' }
  /** `vorUmstellung`: der gespeicherte Text, wenn eine Migration den Stand auf die heutige Version gebracht hat, sonst `null`. */
  | { art: 'geladen'; stand: Spielstand; vorUmstellung: string | null }
  | { art: 'fehler'; fehler: string; roh: string };

/** Prüft und liest den gespeicherten Text eines Gestüts. Beschädigte Stände werden gemeldet, nicht gelöscht. */
export function ladeSpielstand(roh: string | null, lies: typeof leseSpielstand = leseSpielstand): Ladeergebnis {
  if (!roh) return { art: 'leer' };
  try {
    const { stand, vonVersion } = lies(roh);
    return { art: 'geladen', stand, vorUmstellung: vonVersion < SPIELSTAND_VERSION ? roh : null };
  } catch (e) {
    return { art: 'fehler', fehler: fehlerText(e), roh };
  }
}

/** Liest einen Spielstand aus einer Datei (reiner Spielstand oder Vollpaket). Wirft `Spielfehler` mit lesbarer Meldung. */
export function spielstandAusDatei(text: string): Spielstand {
  return leseSpielstandPaket(text).stand;
}

/** Dateiname für den Export, z. B. „drachengestuet-aschenhorst-j1-w03.json“. */
export function dateiname(stand: Spielstand): string {
  const { jahr, wocheImJahr } = kalender(stand.woche);
  const name = stand.gestuet.name
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `drachengestuet-${name || 'gestuet'}-j${jahr}-w${String(wocheImJahr).padStart(2, '0')}.json`;
}

/** Freundlicher Text zu einem Fehler: Spielfehler bringen eine deutsche Meldung mit. */
export function fehlerText(e: unknown): string {
  if (e instanceof Spielfehler) return e.message;
  if (e instanceof Error && e.name === 'Spielfehler') return e.message;
  if (e instanceof Error) return `Unerwarteter Fehler: ${e.message}`;
  return 'Unerwarteter Fehler.';
}

/** Ein Spielfehler ist eine erwartete Absage des Kerns; alles andere ist ein Programmfehler. */
function istSpielfehler(e: unknown): boolean {
  return e instanceof Spielfehler || (e instanceof Error && e.name === 'Spielfehler');
}

/**
 * Text für die Meldung an den Spieler. Programmfehler stehen zusätzlich in der Konsole, damit sie beim Entwickeln
 * und in den Browser-Prüfungen auffallen und nicht hinter „Unerwarteter Fehler“ verschwinden.
 */
export function fehlerMelden(e: unknown): string {
  if (!istSpielfehler(e)) console.error(e);
  return fehlerText(e);
}

/** Zufälliger Seed für ein neues Spiel. */
export function zufallsSeed(): number {
  const feld = new Uint32Array(1);
  globalThis.crypto?.getRandomValues?.(feld);
  return feld[0] || Math.floor(Math.random() * 2 ** 32);
}
