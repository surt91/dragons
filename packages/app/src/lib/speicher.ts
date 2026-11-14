/**
 * Speichern und Laden im Browser – reine Hilfen ohne Svelte, damit sie testbar sind.
 * Das Format selbst (Version, Migrationen, Prüfung) liefert der Kern: `serialisiere`/`deserialisiere`.
 */
import { type Spielstand, Spielfehler, deserialisiere, kalender, serialisiere } from '@drachen/kern';

export const SPEICHER_SCHLUESSEL = 'drachengestuet.spielstand.v1';

/** Teil der Web-Storage-Schnittstelle, den wir brauchen (in Tests ersetzbar). */
export interface Speicher {
  getItem(schluessel: string): string | null;
  setItem(schluessel: string, wert: string): void;
  removeItem(schluessel: string): void;
}

export type Ladeergebnis =
  | { art: 'leer' }
  | { art: 'geladen'; stand: Spielstand }
  | { art: 'fehler'; fehler: string; roh: string };

/** Lädt den automatisch gespeicherten Spielstand. Beschädigte Stände werden gemeldet, nicht gelöscht. */
export function ladeSpielstand(speicher: Speicher): Ladeergebnis {
  let roh: string | null;
  try {
    roh = speicher.getItem(SPEICHER_SCHLUESSEL);
  } catch {
    return { art: 'leer' };
  }
  if (!roh) return { art: 'leer' };
  try {
    return { art: 'geladen', stand: deserialisiere(roh) };
  } catch (e) {
    return { art: 'fehler', fehler: fehlerText(e), roh };
  }
}

/** Speichert den Spielstand; liefert eine Fehlermeldung oder `null`. */
export function speichereSpielstand(speicher: Speicher, stand: Spielstand): string | null {
  try {
    speicher.setItem(SPEICHER_SCHLUESSEL, serialisiere(stand));
    return null;
  } catch (e) {
    const voll = e instanceof Error && /quota/i.test(`${e.name} ${e.message}`);
    return voll
      ? 'Der Browserspeicher ist voll – bitte den Spielstand als Datei sichern.'
      : 'Der Spielstand konnte nicht im Browser gespeichert werden.';
  }
}

/** Liest einen Spielstand aus einer Datei (Text). Wirft `Spielfehler` mit lesbarer Meldung. */
export function spielstandAusDatei(text: string): Spielstand {
  return deserialisiere(text);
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
export function istSpielfehler(e: unknown): boolean {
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
