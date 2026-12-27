/**
 * Speichern und Laden im Browser – reine Hilfen ohne Svelte, damit sie testbar sind.
 * Das Format selbst (Version, Migrationen, Prüfung) liefert der Kern: `serialisiere`/`deserialisiere`.
 */
import { SPIELSTAND_VERSION, type Spielstand, Spielfehler, kalender, leseSpielstand, serialisiere } from '@drachen/kern';
import { schreibeGeprueft } from './plaetze.ts';
import { ERSTER_PLATZ, type PlatzId, platzSchluessel } from './platz-schluessel.ts';
import { leseSpielstandPaket } from './spielstand-paket.ts';

/** Hier lag vor ADR 0050 der Rohtext eines Stands, der sich nicht laden ließ; das Menü bietet ihn weiter als Datei an. */
export const BESCHAEDIGT_SCHLUESSEL = 'drachengestuet.spielstand.beschaedigt';
/** Angenommene Obergrenze des Browserspeichers (5 MB). */
export const SPEICHER_GRENZE = 5 * 1024 * 1024;
/** Ab diesem Füllgrad (70 %) warnt die App, den Spielstand zusätzlich als Datei zu sichern. */
export const SPEICHER_WARNSCHWELLE = 0.7;

/** Teil der Web-Storage-Schnittstelle, den wir brauchen (in Tests ersetzbar). */
export interface Speicher {
  getItem(schluessel: string): string | null;
  setItem(schluessel: string, wert: string): void;
  removeItem(schluessel: string): void;
  readonly length?: number;
  key?(index: number): string | null;
}

export interface SpeicherAuslastung {
  /** Genutzte Bytes im Speicher. */
  readonly bytes: number;
  /** Angenommene Obergrenze in Bytes (Standard: 5 MB). */
  readonly grenze: number;
  /** Anteil an der Grenze (`bytes / grenze`). */
  readonly anteil: number;
  /** `true` ab `SPEICHER_WARNSCHWELLE` (70 % der Grenze). */
  readonly warnung: boolean;
}

const utf8Encoder = new TextEncoder();

function byteLaenge(text: string): number {
  return utf8Encoder.encode(text).byteLength;
}

/**
 * Misst die genutzten Bytes des Browserspeichers (`localStorage` bzw. übergebener `Speicher`).
 * Liefert `{ bytes, grenze, anteil, warnung }`, wobei `warnung` ab 70 % von 5 MB gesetzt ist.
 */
export function speicherAuslastung(storage?: Speicher | null, grenze = SPEICHER_GRENZE): SpeicherAuslastung {
  let quelle: Speicher | null = storage ?? null;
  if (storage === undefined) {
    try {
      quelle = globalThis.localStorage ?? null;
    } catch {
      quelle = null;
    }
  }
  if (!quelle) return { bytes: 0, grenze, anteil: 0, warnung: false };
  let bytes = 0;
  try {
    if (typeof quelle.length === 'number' && typeof quelle.key === 'function') {
      for (let i = 0; i < quelle.length; i++) {
        const k = quelle.key(i);
        if (k === null) continue;
        const v = quelle.getItem(k);
        if (v !== null) bytes += byteLaenge(v);
      }
    } else {
      const roh = quelle.getItem(platzSchluessel('spielstand', ERSTER_PLATZ));
      if (roh !== null) bytes = byteLaenge(roh);
    }
  } catch {
    return { bytes: 0, grenze, anteil: 0, warnung: false };
  }
  const anteil = grenze > 0 ? bytes / grenze : 1;
  return { bytes, grenze, anteil, warnung: anteil >= SPEICHER_WARNSCHWELLE };
}

export type Ladeergebnis =
  | { art: 'leer' }
  /** `vorUmstellung`: der gespeicherte Text, wenn eine Migration den Stand auf die heutige Version gebracht hat, sonst `null`. */
  | { art: 'geladen'; stand: Spielstand; vorUmstellung: string | null }
  | { art: 'fehler'; fehler: string; roh: string };

/** Lädt den automatisch gespeicherten Spielstand eines Gestüts. Beschädigte Stände werden gemeldet, nicht gelöscht. */
export function ladeSpielstand(speicher: Speicher, platz: PlatzId, lies: typeof leseSpielstand = leseSpielstand): Ladeergebnis {
  let roh: string | null;
  try {
    roh = speicher.getItem(platzSchluessel('spielstand', platz));
  } catch {
    return { art: 'leer' };
  }
  if (!roh) return { art: 'leer' };
  try {
    const { stand, vonVersion } = lies(roh);
    return { art: 'geladen', stand, vorUmstellung: vonVersion < SPIELSTAND_VERSION ? roh : null };
  } catch (e) {
    return { art: 'fehler', fehler: fehlerText(e), roh };
  }
}

/** Speichert den Spielstand eines Gestüts; liefert eine Fehlermeldung (der alte Stand bleibt) oder `null`. */
export function speichereSpielstand(speicher: Speicher, platz: PlatzId, stand: Spielstand): string | null {
  let text: string;
  try {
    text = serialisiere(stand);
  } catch (e) {
    return `Der Spielstand konnte nicht gespeichert werden. ${fehlerMelden(e)}`;
  }
  return schreibeGeprueft(speicher, platzSchluessel('spielstand', platz), text);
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
